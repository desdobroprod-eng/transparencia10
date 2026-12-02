"""
Gera o mapa do piloto de fiscalização cidadã (frontend/src/lib/mapa-centro-sao-luis.json).

- Contorno da costa: ilha Upaon-Açu (Ilha de São Luís) no OpenStreetMap, via
  Nominatim, recortado na região do Centro, MENOS as áreas de água do OSM
  (Overpass: Rio Anil, Rio Bacanga, Lagoa da Jansen etc.). Sem subtrair os
  rios, o polígono da ilha mostra o Centro como terra contínua.
  Dados © colaboradores do OpenStreetMap, licença ODbL — o crédito aparece na tela.
- Posição de cada obra: endereço citado no próprio contrato, geocodificado no
  OpenStreetMap em 27/10/2026. Quando o contrato não traz endereço que o OSM
  encontre, usa o bairro e marca "aproximado".

- Cidade 3D (frontend/src/lib/mapa-centro-3d.json): quarteirões formados pela
  malha de ruas do OSM, praças e os prédios que o OSM tem mapeados no Centro
  (igrejas, palácios, mercados), com o nome quando existe. O OSM não tem a
  planta de cada casa do Centro; por isso a massa urbana é o quarteirão.
  O traçado das ruas ("vias") serve para as luzes da rua e do trânsito.

Coordenadas saem em metros, relativas a um ponto de origem no Centro
(x = leste, y = norte), prontas para o Three.js.

Uso: python3 scripts/gerar-mapa-fiscalizacao.py
"""

import json
import math
import time
from pathlib import Path

import httpx
from shapely.geometry import LineString, box, shape
from shapely.ops import polygonize, unary_union

RAIZ = Path(__file__).resolve().parent.parent
SAIDA = RAIZ / "frontend" / "src" / "lib" / "mapa-centro-sao-luis.json"
SAIDA_3D = RAIZ / "frontend" / "src" / "lib" / "mapa-centro-3d.json"
# Recorte da cidade 3D: Centro Histórico e Madre Deus (~2 km), onde estão as obras.
BBOX_3D = (-44.3110, -2.5440, -44.2930, -2.5240)  # lon_min, lat_min, lon_max, lat_max
UA = {"User-Agent": "PortalTransparenciaCultural/1.0 (contato@10dobroprod.com.br)"}

# Origem do sistema local: Praça João Lisboa.
ORIGEM_LAT, ORIGEM_LON = -2.5291, -44.3032
# Recorte: ~5 km em torno do Centro.
BBOX = (-44.335, -2.555, -44.270, -2.500)  # lon_min, lat_min, lon_max, lat_max

# id do contrato no PNCP -> (lat, lon, local exibido, aproximado?)
OBRAS = {
    "06307102000130-2-000679/2026": (-2.5344761, -44.3011069, "Mercado Central — Praia Grande", False),
    "06307102000130-2-000900/2026": (-2.5308355, -44.2992419, "Antigo Orfanato Santa Luzia — Centro", True),
    "06307102000130-2-000811/2026": (-2.5287209, -44.3037842, "Rua de Nazaré, 135 — Centro", False),
    "06307102000130-2-000236/2025": (-2.5308835, -44.3057027, "Logradouros do Centro Histórico — Praia Grande", True),
    "06307102000130-2-001202/2026": (-2.5290836, -44.3032416, "Fachadas azulejadas — Praça João Lisboa e entorno", False),
    "06307102000130-2-000010/2025": (-2.5405771, -44.2982846, "Av. dos Gaviões, 173 — Madre Deus", True),
    "06307102000130-2-000794/2026": (-2.5284840, -44.3045450, "Escadarias da Praça Benedito Leite", False),
    "06307102000130-2-000094/2024": (-2.5291304, -44.3034540, "Igreja do Rosário dos Pretos — Rua do Egito", False),
}


def para_metros(lat: float, lon: float) -> tuple[float, float]:
    x = (lon - ORIGEM_LON) * 111_320 * math.cos(math.radians(ORIGEM_LAT))
    y = (lat - ORIGEM_LAT) * 110_574
    return round(x, 1), round(y, 1)


def overpass(q: str) -> list:
    """Consulta o Overpass. O servidor público costuma responder "ocupado":
    tenta de novo e alterna entre espelhos."""
    espelhos = ["https://overpass-api.de/api/interpreter",
                "https://overpass.kumi.systems/api/interpreter",
                "https://maps.mail.ru/osm/tools/overpass/api/interpreter"]
    for tentativa in range(9):
        try:
            r = httpx.post(espelhos[tentativa % 3], data={"data": q}, headers=UA, timeout=200)
            if r.status_code == 200 and r.text.lstrip().startswith("{"):
                return r.json()["elements"]
        except httpx.HTTPError:
            pass
        time.sleep(5 * (tentativa + 1))
    raise SystemExit("Overpass indisponível — tente de novo mais tarde.")


def aguas_osm():
    """Polígonos de água (natural=water) no recorte, montados a partir das vias."""
    lon0, lat0, lon1, lat1 = BBOX
    elementos = overpass(
        f'[out:json][timeout:90];(way["natural"="water"]({lat0},{lon0},{lat1},{lon1});'
        f'relation["natural"="water"]({lat0},{lon0},{lat1},{lon1}););out geom;')
    linhas = []
    for el in elementos:
        if el["type"] == "way" and el.get("geometry"):
            linhas.append(LineString([(g["lon"], g["lat"]) for g in el["geometry"]]))
        for m in el.get("members", []):
            if m.get("role") == "outer" and m.get("geometry"):
                linhas.append(LineString([(g["lon"], g["lat"]) for g in m["geometry"]]))
    return unary_union(list(polygonize(unary_union(linhas))))


def _m(geom):
    """Converte uma geometria lon/lat para metros locais."""
    from shapely.ops import transform
    return transform(lambda lon, lat, z=None: para_metros_f(lat, lon), geom)


def para_metros_f(lat, lon):
    x = (lon - ORIGEM_LON) * 111_320 * math.cos(math.radians(ORIGEM_LAT))
    y = (lat - ORIGEM_LAT) * 110_574
    return x, y


def _anel(poligono, casas=1):
    return [[round(x, casas), round(y, casas)] for x, y in poligono.exterior.coords][:-1]


def cidade_3d(ilha_ll) -> dict:
    """Quarteirões, praças, prédios e nomes de ruas do Centro, em metros."""
    lon0, lat0, lon1, lat1 = BBOX_3D
    cx = f"({lat0},{lon0},{lat1},{lon1})"
    vias_tipo = "primary|secondary|tertiary|residential|pedestrian|living_street|unclassified"
    elementos = overpass(
        f'[out:json][timeout:120];(way["building"]{cx};way["highway"~"^({vias_tipo})$"]{cx};'
        f'way["leisure"~"^(park|garden)$"]{cx};way["place"="square"]{cx};);out geom tags;')

    recorte = _m(box(*BBOX_3D))
    terra = _m(ilha_ll).intersection(recorte)
    ruas, predios, pracas, nomes_rua, vias = [], [], [], {}, []
    for el in elementos:
        tags = el.get("tags", {})
        pts = [(g["lon"], g["lat"]) for g in el.get("geometry", [])]
        if len(pts) < 2:
            continue
        if "highway" in tags:
            linha = _m(LineString(pts))
            ruas.append(linha)
            # Traçado da via, para as luzes da rua e do trânsito na cena 3D.
            if tags["highway"] != "pedestrian":
                vias.append((linha, tags["highway"] in ("primary", "secondary", "tertiary")))
            nome = tags.get("name")
            if nome and tags["highway"] in ("primary", "secondary", "tertiary"):
                # guarda o trecho mais longo de cada rua para posicionar o nome
                if nome not in nomes_rua or linha.length > nomes_rua[nome].length:
                    nomes_rua[nome] = linha
        elif len(pts) >= 4 and pts[0] == pts[-1]:
            from shapely.geometry import Polygon
            pol = _m(Polygon(pts)).buffer(0)
            if pol.is_empty or pol.geom_type != "Polygon":
                continue
            if "building" in tags:
                niveis = tags.get("building:levels", "")
                altura = float(niveis) * 3.4 if niveis.replace(".", "").isdigit() else (11.0 if tags.get("name") else 8.0)
                predios.append((pol, min(altura, 45.0), tags.get("name", "")))
            else:
                pracas.append(pol)

    # Quarteirão = área fechada pelas ruas, recuada meia largura de rua.
    malha = unary_union(ruas + [recorte.boundary, terra.boundary])
    area_pracas = unary_union(pracas) if pracas else None
    quadras = []
    for q in polygonize(malha):
        if not (350 < q.area < 60_000):
            continue
        q = q.intersection(terra).buffer(-5.5)
        if area_pracas is not None:
            q = q.difference(area_pracas.buffer(1))
        for parte in ([q] if q.geom_type == "Polygon" else getattr(q, "geoms", [])):
            if parte.geom_type == "Polygon" and parte.area > 250:
                quadras.append(parte.simplify(1.2))

    def rotulo_rua(nome, linha):
        meio = linha.interpolate(0.5, normalized=True)
        a, b = linha.interpolate(0.45, normalized=True), linha.interpolate(0.55, normalized=True)
        return {"nome": nome, "x": round(meio.x, 1), "y": round(meio.y, 1),
                "ang": round(math.atan2(b.y - a.y, b.x - a.x), 3)}

    return {
        "fonte": "© colaboradores do OpenStreetMap (ODbL)",
        "limite": [round(v, 1) for v in recorte.bounds],
        "quadras": [_anel(q) for q in quadras],
        "pracas": [_anel(p.simplify(1.0)) for p in pracas if p.area > 150],
        "predios": [{"p": _anel(p.simplify(0.6)), "h": round(h, 1), **({"nome": n} if n else {})}
                    for p, h, n in predios if p.area > 40],
        "ruas": [rotulo_rua(n, l) for n, l in sorted(nomes_rua.items(), key=lambda kv: -kv[1].length)[:14]],
        # t = 1 para avenidas e ruas de ligação (onde a cena mostra trânsito), 0 para ruas locais.
        "vias": [{"p": [[round(x, 1), round(y, 1)] for x, y in l.simplify(1.5).coords], "t": int(principal)}
                 for l, principal in vias if l.length > 25],
    }


def main() -> None:
    r = httpx.get(
        "https://nominatim.openstreetmap.org/search",
        params={"q": "Upaon-Açu", "format": "json", "limit": 1,
                "polygon_geojson": 1, "polygon_threshold": 0.0001},
        headers=UA, timeout=120,
    )
    ilha = shape(r.json()[0]["geojson"]).intersection(box(*BBOX))
    ilha = ilha.difference(aguas_osm())
    cidade = cidade_3d(ilha)
    ilha = ilha.simplify(0.00005)
    poligonos = [ilha] if ilha.geom_type == "Polygon" else list(ilha.geoms)

    terra = []
    for p in poligonos:
        if p.area < 1e-6:
            continue
        externo = [para_metros(lat, lon) for lon, lat in p.exterior.coords]
        furos = [[para_metros(lat, lon) for lon, lat in f.coords] for f in p.interiors]
        terra.append({"externo": externo, "furos": furos})

    obras = {
        cid: {"x": para_metros(lat, lon)[0], "y": para_metros(lat, lon)[1],
              "local": local, "aproximado": aprox, "lat": lat, "lon": lon}
        for cid, (lat, lon, local, aprox) in OBRAS.items()
    }

    SAIDA.write_text(json.dumps({
        "fonte": "© colaboradores do OpenStreetMap (ODbL)",
        "origem": {"lat": ORIGEM_LAT, "lon": ORIGEM_LON, "nome": "Praça João Lisboa"},
        "terra": terra,
        "obras": obras,
    }, ensure_ascii=False), encoding="utf-8")
    SAIDA_3D.write_text(json.dumps(cidade, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{SAIDA_3D.relative_to(RAIZ)}: {len(cidade['quadras'])} quarteirões, {len(cidade['predios'])} prédios, "
          f"{len(cidade['pracas'])} praças, {len(cidade['ruas'])} nomes de rua, {SAIDA_3D.stat().st_size // 1024} KB")
    pontos = sum(len(t["externo"]) for t in terra)
    print(f"{SAIDA.relative_to(RAIZ)}: {len(terra)} polígono(s), {pontos} pontos, {len(obras)} obras")


if __name__ == "__main__":
    main()
