# Quantum accuracy and implementation notes

Qubit Quest teaches six quantum-computing ideas through simulated experiments. Newton is an ordinary, classical cat operating a fictional Circuit Bar; the game does not propose experiments on real cats. The physicists' dialogue is fictionalised, not historical quotation.

## What actually computes the results

The standalone webpage uses `src/quantum.js`, a classical JavaScript state-vector simulator. It initializes one or two qubits in the all-zero state, applies each selected gate, computes Born probabilities from squared amplitudes, and samples measurement outcomes. Histograms are computed at run time; they are not canned distributions. The browser version does **not** call Qiskit, IBM hardware, or an external API.

All supported gates have real matrix elements, so real amplitudes are sufficient for the game's circuits. The implementation is intentionally limited to H, X, Z, CNOT, the Grover phase oracle (Mark), and diffusion (Mirror). It is not a general complex-amplitude quantum SDK, and it does not model noise or decoherence. Rounding cleanup below `1e-12` removes numerical residue; sampling uses the browser's ordinary pseudorandom generator and is not suitable for cryptographic keys.

The optional `backend/app.py` supplies `/run` and `/bb84` endpoints using Qiskit AerSimulator. It is a separate local service, with setup instructions in `backend/README.md`; the delivered webpage does not automatically connect to it. The static Vercel site needs no Python service. Aer is also a classical simulator, not a quantum processor. See the official [AerSimulator reference](https://qiskit.github.io/qiskit-aer/stubs/qiskit_aer.AerSimulator.html).

## The six discoveries

| Laboratory | Experiment and computed result | Important interpretation |
| --- | --- | --- |
| Planck: measurement | Start at 0; X gives 1 with probability 1. Repeating the circuit gives 1 again. | One shot means a fresh preparation, gate sequence, and measurement. A measured qubit yields one bit, not a fractional bit. Discrete energies occur in appropriate quantum systems; this is not a claim that every possible energy is discrete. |
| Heisenberg: superposition | H on 0 gives probabilities 1/2 and 1/2. A second H, before measurement, restores 0. | Superposition carries amplitudes, including phase information. It is not merely an unknown classical coin value. Repeated shots need not divide exactly in half. |
| Einstein: entanglement | H on q0 followed by CNOT(q0 → q1) prepares a Bell state. Only 00 and 11 occur, each with probability 1/2. | Individual bits are random. Their same-basis correlations cannot transmit a chosen message faster than light. Matching outcomes alone are not an experimental proof of entanglement; the known circuit prepares the entangled state. |
| Feynman: interference | H–H yields 0; H–Z–H yields 1. | Z changes relative phase in this superposition. It does not directly flip computational-basis measurement probabilities. The final H makes the phase difference observable through interference. |
| Grover: search | H on both qubits, Mark, then Mirror gives the marked two-bit answer with probability 1. | This is a four-item, one-solution toy problem. One iteration is exact for this case, not for arbitrary search sizes. The marked answer is displayed to teach oracle construction; the game is not claiming to discover unknown information without a supplied oracle. |
| Secret Tower: BB84 | Compare random-basis transmission without Eve to full intercept-and-resend. About half the signals survive basis sifting. | In the noiseless model, the first channel has zero errors in kept bits; the attacked channel averages 25%, with finite-sample variation. The interface runs 400 transmissions for a more readable comparison. |

Circuit diagrams run left to right. Outcome strings use Qiskit's ordering: q0 is the **rightmost** digit, so X on q0 of 00 yields 01. The game labels this convention in the two-qubit laboratories. See IBM's [circuit conventions](https://quantum.cloud.ibm.com/learning/en/courses/basics-of-quantum-information/quantum-circuits/circuits) and [superposition lesson](https://quantum.cloud.ibm.com/learning/en/modules/quantum-mechanics/superposition-with-qiskit).

For Grover search, Mark negates the chosen amplitude and Mirror reflects all amplitudes about their mean. The Qiskit decomposition includes the global-phase correction needed to match the browser's returned amplitudes. All four possible marked bitstrings are tested. The larger-scale advantage concerns oracle query complexity, approximately proportional to the square root of the search space for one solution; it does not guarantee a particular wall-clock speedup. See IBM's [Grover tutorial](https://quantum.cloud.ibm.com/docs/en/tutorials/grovers-algorithm).

## BB84 and no-cloning: the limits of the analogy

The lens uses the Z or X basis. X-basis preparation and measurement use H gates. A matching-basis measurement of a basis eigenstate need not disturb it. A wrong-basis measurement can change the state. Eve chooses her basis independently, measures, and resends that measured state. Among sender/receiver basis matches, she picks the wrong basis half the time; then Bob disagrees half the time, giving an average error fraction of 1/4.

No-cloning forbids a universal perfect copier for arbitrary unknown quantum states. It does not forbid copying known, mutually orthogonal basis states, copying a classical bit, or preparing a known state repeatedly. The game introduces this limitation in dialogue; it does not implement a separate mathematical proof or cloning challenge. See [TU Delft's no-cloning lesson](https://ocw.tudelft.nl/course-readings/1-2-5-no-cloning-theorem/).

Real quantum key distribution requires an authenticated classical channel and additional security processing. Only a sacrificed sample of sifted bits is disclosed for error estimation; error correction, privacy amplification, finite-key analysis, and device/channel imperfections matter. The game reveals every kept bit to make the comparison inspectable, so its displayed data are not a usable secret key. Ordinary noise can also cause errors, and an individual error does not prove eavesdropping. This game demonstrates one ideal attack, not a complete secure communications system. For protocol context, see [TU Delft's BB84 lecture](https://ocw.tudelft.nl/course-lectures/5-2-2-quantum-key-distribution/) and the primary [Shor–Preskill security paper](https://arxiv.org/abs/quant-ph/0003004).

## Learning checks and progression

Each chapter ends with a three-choice check and an explanation. An incorrect answer still allows learning and progression; a badge certifies that the player completed the experiment and reviewed the check, not that every answer was correct. The field report separately counts correct first answers out of six. The first response is recorded immediately and saved to browser storage when available, before collecting the badge. Leaving the laboratory or replaying it does not replace that record. A new adventure resets the record. This is local learning feedback, not a secure examination or a validated measurement of learning effectiveness.

Circuit success is checked against the computed probabilities rather than exact random histogram counts. A correct 50/50 circuit therefore never fails merely because its 1,024 sampled shots are not split 512/512. The BB84 finale asks the player to run and compare both channels; it does not force the random sample to equal 25%.

## Design decisions

- The game runs offline from one file instead of depending on a Flask server. The browser computes every playable result; the Qiskit backend is an optional server-based demo path.
- The world has three towns, five badge laboratories and a final tower.
- BB84 uses 400 transmissions for a stable comparison; the API and tests also support 200.
- Quantum wording is qualified where needed: wrong-basis disturbance, no faster-than-light signalling, arbitrary-state no-cloning, finite-sample variation, and Grover's query-model limitation.
- The game makes no claim of running on quantum hardware, guaranteed judging scores, or proven educational effectiveness.

## Verification record

Verified on 30 October 2026:

- `node --test tests/quantum.test.cjs`: **13 passing tests** under Node.js 22.21.0. Coverage includes deterministic X, H probabilities and sampling variation, H–H and H–Z–H, Bell correlations, bit ordering, reversed CNOT control, all four Grover marks, input rejection, both BB84 modes, fixed lenses, and empty sifted samples.
- `backend/.venv/Scripts/python.exe -m unittest -v test_backend.py` from `backend`: **6 passing tests** under Python 3.12.2, Flask 3.1.3, Qiskit 2.6.1, and Qiskit Aer 0.17.2. These execute actual Aer circuits for the taught gates, all four Grover targets, BB84, and HTTP validation.

The JavaScript tests use seeded randomness for reproducibility. Statistical assertions use broad, meaningful tolerances; neither engine fabricates a desired count. Backend package versions are pinned to the versions tested locally. These checks establish the selected simulation behavior, not the security of a physical quantum network.

## The visualiser

Every state in the game has real amplitudes, so a single qubit's Bloch vector always lies in the X–Z plane; the lab draws that great circle (up = |0⟩, down = |1⟩, right = |+⟩, left = |−⟩). X, Z and H are half-turns about axes inside that plane, so the true path of the arrow's tip, projected onto the drawing, is a straight chord. The animation follows that chord (the arrow briefly shortens as it passes "through" the sphere) rather than swinging around the rim, which would wrongly suggest passing through other states. Amplitude bars show signed amplitudes; probability is the square of a bar's height. For two qubits the Bloch view is replaced by four amplitude bars, because an entangled pair has no single-qubit arrows.
