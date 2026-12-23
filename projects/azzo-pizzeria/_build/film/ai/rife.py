"""RIFE sur processeur : image intermédiaire à un instant t quelconque entre deux images.

Réseau IFNet de Practical-RIFE (Zhewei Huang et al., https://github.com/hzwer/Practical-RIFE, MIT),
dans la version de vs-rife (HolyWu, https://github.com/HolyWu/vs-rife, MIT) : voir LICENCES.md.
Les poids (flownet_v4.22.pkl) sont téléchargés par enhance.py."""
import importlib, math, sys, pathlib, numpy as np, torch, torch.nn.functional as F
HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))


class Rife:
    def __init__(self, ver, w, h, scale=1.0, bf16=False):
        mod = importlib.import_module("IFNet_HDv3_v" + ver.replace(".", "_"))
        sd = torch.load(HERE / "weights" / f"flownet_v{ver}.pkl", map_location="cpu", weights_only=True)
        sd = {k.replace("module.", ""): v for k, v in sd.items() if "module." in k}
        self.net = mod.IFNet(scale, False)
        self.net.load_state_dict(sd, strict=False)
        self.net.eval()
        self.enc = mod.Head()
        self.enc.load_state_dict({k.replace("encode.", ""): v for k, v in sd.items() if k.startswith("encode.")})
        self.enc.eval()
        tmp = max(64, int(64 / scale))
        self.w, self.h = w, h
        self.pw, self.ph = math.ceil(w / tmp) * tmp, math.ceil(h / tmp) * tmp
        self.div = torch.tensor([(self.pw - 1.0) / 2.0, (self.ph - 1.0) / 2.0])
        gx = torch.linspace(-1.0, 1.0, self.pw).view(1, 1, 1, self.pw).expand(-1, -1, self.ph, -1)
        gy = torch.linspace(-1.0, 1.0, self.ph).view(1, 1, self.ph, 1).expand(-1, -1, -1, self.pw)
        self.grid = torch.cat([gx, gy], 1)
        self.bf16 = bf16

    @torch.inference_mode()
    def prep(self, rgb):
        """rgb : tableau HxWx3 uint8 -> (image, caractéristiques) pour interp()."""
        x = torch.from_numpy(np.ascontiguousarray(rgb)).permute(2, 0, 1)[None].float() / 255
        x = F.pad(x, (0, self.pw - self.w, 0, self.ph - self.h), mode="replicate")
        with torch.autocast("cpu", dtype=torch.bfloat16, enabled=self.bf16):
            f = self.enc(x)
        return x, f.float()

    @torch.inference_mode()
    def interp(self, a, b, t):
        (x0, f0), (x1, f1) = a, b
        ts = torch.full((1, 1, self.ph, self.pw), float(t))
        with torch.autocast("cpu", dtype=torch.bfloat16, enabled=self.bf16):
            y = self.net(x0, x1, ts, self.div, self.grid, f0, f1)
        y = y.float()[:, :, :self.h, :self.w].clamp(0, 1)
        return (y[0].permute(1, 2, 0).numpy() * 255 + .5).astype(np.uint8)
