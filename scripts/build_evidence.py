import argparse
import hashlib
import json
import re
from fractions import Fraction
from pathlib import Path

import numpy
import torch

SITE = Path(__file__).resolve().parents[1]
WORKSPACE = SITE.parent
BUFFER_SUFFIXES = ("running_mean", "running_var", "num_batches_tracked")
EPOCH_LINE = re.compile(r"^Epoch (\d+) \| Loss: [\d.]+ \| Val Acc: ([\d.]+)")


def source(path: Path) -> dict:
    resolved = path.resolve()
    name = resolved.name
    if resolved.is_relative_to(WORKSPACE):
        name = resolved.relative_to(WORKSPACE).as_posix()

    digest = hashlib.sha256(resolved.read_bytes()).hexdigest()
    return {"file": name, "sha256": digest}


def learned_parameters(state: dict) -> int:
    total = 0
    for key, tensor in state.items():
        # running statistics and the mel filter bank are not learned
        if key.endswith(BUFFER_SUFFIXES) or key.startswith("mel_transform"):
            continue
        total += tensor.numel()
    return total


def class_count(state: dict) -> int:
    weights = [
        k for k in state if k.startswith("classifier.") and k.endswith(".weight")
    ]
    return state[weights[-1]].shape[0]


def neuralgraph(weights: Path, evaluation: Path, released: Path) -> dict:
    # the checkpoint stores its metrics as numpy scalars
    allowed = [
        numpy._core.multiarray.scalar,
        numpy.dtype,
        numpy.dtypes.Float64DType,
        numpy.dtypes.Int64DType,
    ]
    with torch.serialization.safe_globals(allowed):
        checkpoint = torch.load(weights, map_location="cpu", weights_only=True)

    state = checkpoint["model_state_dict"]
    config = checkpoint["config"]
    results = json.loads(evaluation.read_text(encoding="utf-8"))

    for key in ("tp", "tn", "fp", "fn"):
        if int(checkpoint["metrics"][key]) != results[key]:
            raise SystemExit(
                f"{key} differs between {weights.name} and {evaluation.name}"
            )

    # the second pass over the same weights, see evaluate_released.py
    measured = json.loads(released.read_text(encoding="utf-8"))
    if measured["checkpoint"]["sha256"] != source(weights)["sha256"]:
        raise SystemExit(f"{released.name} was measured on other weights")

    related = measured["related_windows"]
    no_copies = measured["no_exact_copy"]

    return {
        "sources": [source(weights), source(evaluation), source(released)],
        "tensor_groups": sorted({key.split(".")[0] for key in state}),
        "use_graph": config["use_graph"],
        "pieces": config["num_channels"],
        "piece_length": config["time_steps"],
        "row_values": measured["dataset"]["values_per_row"],
        "file_segments": measured["file_layout"]["segments"],
        "segment_length": measured["file_layout"]["segment_length"],
        "classes": class_count(state),
        "parameters": learned_parameters(state),
        "epoch": checkpoint["epoch"],
        "threshold": results["threshold"],
        "accuracy": results["accuracy"],
        "sensitivity": results["sensitivity"],
        "specificity": results["specificity"],
        "precision": results["precision"],
        "auc_roc": results["auc_roc"],
        "test_windows": results["total_samples"],
        "seizure_windows": results["seizure_samples"],
        "test_copies": related["test_windows_with_exact_copy_in_train"],
        "seizure_copies": related["test_seizure_windows_with_exact_copy_in_train"],
        "seizure_windows_without_copies": no_copies["seizure_windows"],
        "found_without_copies": no_copies["tp"],
        "sensitivity_without_copies": no_copies["sensitivity"],
    }


def validation_log(log: Path) -> tuple[dict[int, float], int]:
    lines = log.read_text(encoding="utf-8").splitlines()
    accuracy: dict[int, float] = {}
    best_line = 0

    for number, line in enumerate(lines):
        match = EPOCH_LINE.match(line)
        if not match:
            continue

        epoch, value = int(match.group(1)), float(match.group(2))
        if accuracy.get(epoch, value) != value:
            raise SystemExit(f"epoch {epoch} is logged twice with different values")
        if value > max(accuracy.values(), default=0.0):
            best_line = number
        accuracy[epoch] = value

    # the confusion matrix is the three rows after its heading
    heading = lines.index("Confusion Matrix:", best_line)
    rows = " ".join(lines[heading + 1 : heading + 4])
    slices = sum(int(cell) for cell in re.findall(r"\d+", rows))
    return accuracy, slices


def braingate(weights: Path, log: Path, evaluation: Path) -> dict:
    state = torch.load(weights, map_location="cpu", weights_only=True)
    accuracy, slices = validation_log(log)
    best_epoch = max(accuracy, key=lambda epoch: accuracy[epoch])

    # the same weights scored again, see evaluate.py in mri-model
    measured = json.loads(evaluation.read_text(encoding="utf-8"))
    if measured["run"]["weights_sha256"] != source(weights)["sha256"]:
        raise SystemExit(f"{evaluation.name} was measured on other weights")

    return {
        "sources": [source(weights), source(log), source(evaluation)],
        "tensor_groups": sorted({key.split(".")[0] for key in state}),
        "classes": class_count(state),
        "parameters": learned_parameters(state),
        "epochs_logged": len(accuracy),
        "best_epoch": best_epoch,
        "best_validation_accuracy": accuracy[best_epoch],
        "validation_slices": slices,
        "sample_slices": measured["sample"]["n"],
        "accuracy_one_image": measured["onnx_one_image_per_run"]["accuracy"],
        "accuracy_in_batches": measured["batches_of_16"]["accuracy"],
    }


def echonet(weights: Path) -> dict:
    checkpoint = torch.load(weights, map_location="cpu", weights_only=True)
    state = checkpoint["model_state_dict"]
    config = checkpoint["config"]

    prefix = "transformer.transformer.layers."
    layers = {
        key[len(prefix) :].split(".")[0] for key in state if key.startswith(prefix)
    }

    # the smallest test set that can give exactly this accuracy
    accuracy = checkpoint["test_acc"]
    fraction = Fraction(accuracy).limit_denominator(1000)
    pair = [fraction.numerator, fraction.denominator]
    exact = pair[0] / pair[1] == accuracy

    return {
        "sources": [source(weights)],
        "tensor_groups": sorted({key.split(".")[0] for key in state}),
        "classes": class_count(state),
        "parameters": learned_parameters(state),
        "transformer_layers": len(layers),
        "sample_rate_hz": config["sample_rate"],
        "clip_seconds": config["duration"],
        "epoch": checkpoint["epoch"],
        "test_accuracy": accuracy,
        "test_accuracy_fraction": pair if exact else None,
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--weights-dir", type=Path, default=SITE / "backend/static")
    parser.add_argument(
        "--seizure-eval",
        type=Path,
        default=WORKSPACE / "seizure-model/outputs/evaluation_results.json",
    )
    parser.add_argument(
        "--seizure-released",
        type=Path,
        default=WORKSPACE / "seizure-model/outputs/released_eval.json",
    )
    parser.add_argument(
        "--mri-log", type=Path, default=WORKSPACE / "mri-model/datalog.txt"
    )
    parser.add_argument(
        "--mri-eval",
        type=Path,
        default=WORKSPACE / "mri-model/results/raw/evaluation.json",
    )
    parser.add_argument("--out", type=Path, default=SITE / "frontend/src/evidence.json")
    args = parser.parse_args()

    weights = args.weights_dir
    evidence = {
        "neuralgraph": neuralgraph(
            weights / "neuralgraph_weights_v1.0.pt",
            args.seizure_eval,
            args.seizure_released,
        ),
        "braingate": braingate(
            weights / "braingate_weights_v1.0.pt", args.mri_log, args.mri_eval
        ),
        "echonet": echonet(weights / "echonet_weights_v1.0.pt"),
    }

    text = json.dumps(evidence, indent=2) + "\n"
    args.out.write_text(text, encoding="utf-8", newline="\n")
    print(args.out)


if __name__ == "__main__":
    main()
