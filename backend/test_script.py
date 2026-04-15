import json
from analytics import analyze_defects

class MockBox:
    def __init__(self):
        import torch
        self.cls = [torch.tensor([0])]
        self.conf = [torch.tensor([0.9])]
        self.xyxy = [torch.tensor([10.0, 10.0, 50.0, 50.0])]

class MockResults:
    def __init__(self):
        self.boxes = [MockBox()]
        self.orig_shape = (100, 100)
        self.names = {0: "pathole"}

res = analyze_defects(MockResults())
print(json.dumps(res, indent=2))
