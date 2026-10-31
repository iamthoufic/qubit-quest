# Optional Qiskit service

The standalone game calculates its results with the browser state-vector engine in `src/quantum.js`. It is a classical simulation, not Qiskit or a quantum processor. This optional service implements Qiskit/Aer endpoints for a separate local demo or future client integration. The single-file game does not require Python or this service. It does not automatically use this service.

From the repository root in PowerShell:

```powershell
python -m venv backend/.venv
backend/.venv/Scripts/python.exe -m pip install -r backend/requirements.txt
backend/.venv/Scripts/python.exe backend/app.py
```

The server listens on `http://127.0.0.1:5000`. It is for a local development/demo session, not a production Flask server. `/health` reports the engine. The static Vercel deployment does not host this Python service.

## API

`POST /run` accepts JSON:

```json
{"qubits":2,"gates":[{"type":"H","target":0},{"type":"CNOT","control":0,"target":1}],"shots":1024}
```

Returns `counts`, exact `probabilities`, real `state` amplitudes, and `engine`. Qubit 0 is the rightmost bit, matching Qiskit. All outcomes are returned, including zero-count outcomes. Each shot starts from the prepared circuit; it is not another measurement of the already-collapsed state. Supported gates: H, X, Z, CNOT (alias CX), MARK, MIRROR. MARK and MIRROR require two qubits. Pass a `marked` integer from 0 to 3 in the request or MARK gate. A compact tuple format, e.g. `["cx",0,1]`, is also accepted.

`POST /bb84` accepts `{"n":200,"eve":true}` and optional `bobBasis` (`"random"`, `"Z"`, or `"X"`). It returns `sent`, `kept`, `errors`, `errorRate`, `records`, and `engine`. The snake-case alias `error_rate` is also included. Qiskit circuits physically measure in the chosen basis; Eve's post-measurement state is passed to Bob. Counts are sampled with AerSimulator. No-Eve sifted bits agree in this noiseless model; full random-basis intercept-resend introduces an average 25% sifted-bit error rate, with finite-sample variation.

This is an educational model: real BB84 also requires an authenticated classical channel, disclosed test bits, error correction, privacy amplification, finite-key analysis, and handling of device/channel imperfections. Measuring in the matching basis need not disturb the state. Noise can also cause errors; an observed error alone does not prove eavesdropping. Unknown arbitrary states cannot be perfectly cloned, while known orthogonal states can be copied.

## Verify

```powershell
Set-Location backend
.venv/Scripts/python.exe -m unittest -v test_backend.py
```

Tests cover the basic circuits, phase interference, Bell correlations, all four Grover targets, BB84, and HTTP validation. The JavaScript tests are independent and run from the repository root with `node --test tests/quantum.test.cjs`.

Verified locally with Python 3.12.2, Flask 3.1.3, Qiskit 2.6.1, and Qiskit Aer 0.17.2: all six backend tests pass. The service caps default numeric worker counts because these one- and two-qubit circuits do not benefit from large thread pools.

Implementation references: [Qiskit AerSimulator](https://qiskit.github.io/qiskit-aer/stubs/qiskit_aer.AerSimulator.html), [IBM local simulator guide](https://qiskit.qotlabs.org/docs/guides/local-simulators).
