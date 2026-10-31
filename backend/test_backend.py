"""Run from the backend directory: python -m unittest -v test_backend.py"""
import unittest
from app import app, run_circuit, run_bb84


class QuantumBackendTests(unittest.TestCase):
    def test_core_circuits(self):
        for gates, expected in [([], "0"), ([['x', 0]], "1"),
                                ([['h', 0], ['h', 0]], "0"),
                                ([['h', 0], ['z', 0], ['h', 0]], "1")]:
            result = run_circuit({"qubits": 1, "gates": gates, "shots": 128})
            self.assertEqual(result["counts"][expected], 128)

    def test_superposition_and_bell(self):
        h = run_circuit({"gates": [{"type": "H"}]})
        self.assertAlmostEqual(h["probabilities"]["1"], 0.5)
        bell = run_circuit({"qubits": 2, "gates": [["h", 0], ["cx", 0, 1]]})
        self.assertEqual(bell["counts"]["01"], 0)
        self.assertEqual(bell["counts"]["10"], 0)
        self.assertAlmostEqual(bell["probabilities"]["11"], 0.5)

    def test_all_grover_targets(self):
        for marked in range(4):
            result = run_circuit({"qubits": 2, "marked": marked, "gates": [
                {"type": "H", "target": 0}, {"type": "H", "target": 1},
                {"type": "MARK"}, {"type": "MIRROR"}]})
            self.assertEqual(result["counts"][format(marked, "02b")], 1024)
            self.assertAlmostEqual(result["state"][marked], 1)

    def test_bb84_no_eve(self):
        result = run_bb84({"n": 200, "eve": False})
        self.assertEqual(result["errors"], 0)
        self.assertGreater(result["kept"], 0)

    def test_bb84_eve(self):
        result = run_bb84({"n": 2000, "eve": True})
        self.assertGreater(result["errorRate"], 0.18)
        self.assertLess(result["errorRate"], 0.32)

    def test_http_validation(self):
        with app.test_client() as client:
            self.assertEqual(client.get('/health').status_code, 200)
            self.assertEqual(client.post('/run', json={"qubits": 9}).status_code, 400)
            self.assertEqual(client.post('/run', json=[]).status_code, 400)
            self.assertEqual(client.post('/bb84', json={"n": 0}).status_code, 400)
            response = client.post('/run', json={"gates": [{"type": "X"}]}, headers={"Origin": "null"})
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.headers['Access-Control-Allow-Origin'], 'null')


if __name__ == '__main__':
    unittest.main()
