"""Réseau d'agrandissement SRVGGNetCompact (Real-ESRGAN, « realesr-general-x4v3 »).

Réécriture minimale de l'architecture publiée par Xintao Wang et al. dans Real-ESRGAN
(https://github.com/xinntao/Real-ESRGAN, licence BSD 3-Clause, voir LICENCES.md),
pour charger ses poids sans installer basicsr. load() mélange les deux jeux de poids officiels
comme l'option « denoise strength » de Real-ESRGAN.
"""
import torch, torch.nn as nn, torch.nn.functional as F


class SRVGGNetCompact(nn.Module):
    def __init__(self, num_feat=64, num_conv=32, upscale=4):
        super().__init__()
        self.upscale = upscale
        body = [nn.Conv2d(3, num_feat, 3, 1, 1), nn.PReLU(num_feat)]
        for _ in range(num_conv):
            body += [nn.Conv2d(num_feat, num_feat, 3, 1, 1), nn.PReLU(num_feat)]
        body.append(nn.Conv2d(num_feat, 3 * upscale * upscale, 3, 1, 1))
        self.body = nn.ModuleList(body)
        self.upsampler = nn.PixelShuffle(upscale)

    def forward(self, x):
        out = x
        for m in self.body:
            out = m(out)
        out = self.upsampler(out)
        return out + F.interpolate(x, scale_factor=self.upscale, mode="nearest")


def load(strong, weak, strength):
    """strength = 1 : modèle général (débruite fort) ; 0 : variante « wdn » (garde le grain)."""
    a = torch.load(strong, map_location="cpu", weights_only=True)
    b = torch.load(weak, map_location="cpu", weights_only=True)
    a = a.get("params_ema", a.get("params", a)); b = b.get("params_ema", b.get("params", b))
    net = SRVGGNetCompact()
    net.load_state_dict({k: strength * a[k] + (1 - strength) * b[k] for k in a}, strict=True)
    return net.eval()
