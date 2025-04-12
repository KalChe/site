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
