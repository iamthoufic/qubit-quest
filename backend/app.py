"""Optional local Qiskit service. The standalone HTML does not need this server."""
from __future__ import annotations

import math
import os
import secrets
from urllib.parse import urlparse

# Tiny teaching circuits do not benefit from machine-wide BLAS/OpenMP pools.
# Cap default worker counts before numerical libraries are imported.
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
os.environ.setdefault("OMP_NUM_THREADS", "2")
os.environ.setdefault("RAYON_NUM_THREADS", "2")

from flask import Flask, jsonify, request
from qiskit import QuantumCircuit, transpile
from qiskit.quantum_info import Statevector
from qiskit_aer import AerSimulator

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 64 * 1024
simulator = AerSimulator(method="statevector", max_parallel_threads=2)


def integer(value, name, minimum, maximum):
    if isinstance(value, bool) or not isinstance(value, int) or not minimum <= value <= maximum:
        raise ValueError(f"{name} must be an integer from {minimum} to {maximum}.")
    return value


def build_circuit(data):
    qubits = integer(data.get("qubits", 1), "qubits", 1, 2)
    shots = integer(data.get("shots", 1024), "shots", 1, 65536)
    marked = integer(data.get("marked", 3), "marked", 0, 3)
    gates = data.get("gates", [])
    if not isinstance(gates, list) or len(gates) > 128:
        raise ValueError("gates must be a list of at most 128 gates.")
    circuit = QuantumCircuit(qubits)
    for gate in gates:
        # Accept both the browser's object format and the compact tuple format.
        if isinstance(gate, list) and gate:
            kind = str(gate[0]).upper()
            if kind in ("CX", "CNOT") and len(gate) == 3:
                gate = {"type": kind, "control": gate[1], "target": gate[2]}
            elif kind in ("H", "X", "Z") and len(gate) == 2:
                gate = {"type": kind, "target": gate[1]}
            elif kind in ("MARK", "MIRROR") and len(gate) == 1:
                gate = {"type": kind}
        if not isinstance(gate, dict):
            raise ValueError("Each gate must be an object or a supported gate tuple.")
        kind = str(gate.get("type", "")).upper()
        if kind in ("H", "X", "Z"):
            target = integer(gate.get("target", 0), "target", 0, qubits - 1)
            getattr(circuit, kind.lower())(target)
        elif kind in ("CNOT", "CX"):
            control = integer(gate.get("control", 0), "control", 0, qubits - 1)
            target = integer(gate.get("target", 1), "target", 0, qubits - 1)
            if control == target:
                raise ValueError("CNOT needs different control and target qubits.")
            circuit.cx(control, target)
        elif kind == "MARK":
            if qubits != 2:
                raise ValueError("MARK requires two qubits.")
            index = integer(gate.get("marked", marked), "marked", 0, 3)
            zeros = [q for q in range(2) if not index & (1 << q)]
            for q in zeros:
                circuit.x(q)
            circuit.cz(0, 1)
            for q in zeros:
                circuit.x(q)
        elif kind == "MIRROR":
            if qubits != 2:
                raise ValueError("MIRROR requires two qubits.")
            circuit.h([0, 1])
            circuit.x([0, 1])
            circuit.cz(0, 1)
            circuit.x([0, 1])
            circuit.h([0, 1])
            # The decomposition above is I-2|s><s|. Correct its global phase
            # so the returned state matches the browser's 2|s><s|-I exactly.
            circuit.global_phase += math.pi
        else:
            raise ValueError(f"Unsupported gate: {kind}")
    return circuit, shots


def run_circuit(data):
    circuit, shots = build_circuit(data)
    vector = Statevector.from_instruction(circuit)
    labels = [format(i, f"0{circuit.num_qubits}b") for i in range(2 ** circuit.num_qubits)]
    probabilities = {label: float(abs(vector.data[i]) ** 2) for i, label in enumerate(labels)}
    state = [0.0 if abs(amplitude.real) < 1e-12 else float(amplitude.real) for amplitude in vector.data]
    circuit.measure_all()
    result = simulator.run(transpile(circuit, simulator), shots=shots).result()
    sampled = result.get_counts()
    return {"counts": {label: sampled.get(label, 0) for label in labels},
            "probabilities": probabilities, "state": state, "engine": "Qiskit AerSimulator"}


def run_bb84(data):
    n = integer(data.get("n", 200), "n", 1, 10000)
    eve = data.get("eve", False)
    if not isinstance(eve, bool):
        raise ValueError("eve must be a boolean.")
    lens = data.get("bobBasis", "random")
    if lens not in ("random", "Z", "X"):
        raise ValueError("bobBasis must be random, Z, or X.")
    records, circuits = [], []
    for _ in range(n):
        alice_bit = secrets.randbelow(2)
        alice_basis = "X" if secrets.randbelow(2) else "Z"
        bob_basis = ("X" if secrets.randbelow(2) else "Z") if lens == "random" else lens
        eve_basis = ("X" if secrets.randbelow(2) else "Z") if eve else None
        circuit = QuantumCircuit(1, 2 if eve else 1)
        if alice_bit:
            circuit.x(0)
        if alice_basis == "X":
            circuit.h(0)
        if eve:
            if eve_basis == "X":
                circuit.h(0)
            circuit.measure(0, 1)
            # After measurement the qubit is the state Eve resends.
            if eve_basis == "X":
                circuit.h(0)
        if bob_basis == "X":
            circuit.h(0)
        circuit.measure(0, 0)
        circuits.append(circuit)
        records.append({"aliceBit": alice_bit, "aliceBasis": alice_basis,
                        "bobBasis": bob_basis, "eveBasis": eve_basis})
    result = simulator.run(transpile(circuits, simulator, num_processes=1), shots=1, memory=True).result()
    kept = errors = 0
    for index, record in enumerate(records):
        bits = result.get_memory(index)[0].replace(" ", "")
        record["bobBit"] = int(bits[-1])
        record["eveBit"] = int(bits[-2]) if eve else None
        record["kept"] = record["aliceBasis"] == record["bobBasis"]
        record["error"] = record["kept"] and record["aliceBit"] != record["bobBit"]
        kept += record["kept"]
        errors += record["error"]
    rate = errors / kept if kept else 0
    return {"sent": n, "kept": kept, "errors": errors, "errorRate": rate,
            "error_rate": rate, "records": records, "engine": "Qiskit AerSimulator"}


@app.after_request
def local_cors(response):
    origin = request.headers.get("Origin", "")
    if origin == "null" or urlparse(origin).hostname in ("localhost", "127.0.0.1", "[::1]", "::1"):
        response.headers["Access-Control-Allow-Origin"] = origin
        response.headers["Vary"] = "Origin"
        response.headers["Access-Control-Allow-Headers"] = "Content-Type"
        response.headers["Access-Control-Allow-Methods"] = "POST, GET, OPTIONS"
    return response


@app.get("/health")
def health():
    return jsonify({"ok": True, "engine": "Qiskit AerSimulator"})


def request_object():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        raise ValueError("Request body must be a JSON object.")
    return data


@app.post("/run")
def run_route():
    try:
        return jsonify(run_circuit(request_object()))
    except (ValueError, TypeError) as error:
        return jsonify({"error": str(error)}), 400


@app.post("/bb84")
def bb84_route():
    try:
        return jsonify(run_bb84(request_object()))
    except (ValueError, TypeError) as error:
        return jsonify({"error": str(error)}), 400


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)
