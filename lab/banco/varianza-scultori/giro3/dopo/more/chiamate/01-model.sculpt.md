# model.sculpt · primo · claude-opus-5-5 · 9 s · 9577 token d'ingresso (9185 in cache), 773 d'uscita, 0 di ragionamento · $0.02

## Richiesta

Sculpt: Cespuglio di more
What it looks like: un rovo basso e folto, coi tralci spinosi e le more nere
Class: bush · box 20 × 20 × 16 voxels · at least 8 tall

## Risposta

<sequence values="BLHDTVrMm" size="20 20 16" symmetry="(xy)" name="Rovo di more">
  <color symbol="L" value="4a7a3a" name="foglie"/>
  <color symbol="H" value="6f9f50" name="foglie chiare"/>
  <color symbol="T" value="6b3a3a" name="tralci"/>
  <color symbol="M" value="1e1424" name="more"/>
  <color symbol="D" hidden="True" name="segno"/>
  <color symbol="V" hidden="True" name="lo spazio del rovo"/>
  <color symbol="r" hidden="True" name="punta di un tralcio"/>
  <color symbol="m" hidden="True" name="segno di mora"/>
  <ellipsoid at="10 10 0" size="19 19 11" color="V"/>
  <box at="10 10 0" size="1 1 1" color="T"/>
  <!-- Arching canes from the foot -->
  <one steps="4" in="V T" out="r T"/>
  <prl steps="1" in="VV *T" out="r* **" p="0.6"/>
  <one steps="45">
    <rule in="V r" out="r T"/>
    <rule in="Vr" out="rT"/>
    <rule in="Vr" out="rT"/>
    <rule in="V* *r" out="r* *T"/>
  </one>
  <all in="r" out="T"/>
  <!-- Leaves around the canes -->
  <one steps="650" symmetry="(xyz)">
    <rule in="TV" out="TL"/>
    <rule in="LV" out="LL"/>
  </one>
  <all in="V" out="B"/>
  <convolution neighborhood="Moore" steps="2">
    <rule in="B" out="L" values="L" sum="15..26"/>
    <rule in="L" out="B" values="L" sum="1..5"/>
  </convolution>
  <!-- Berries in small clusters on the outside -->
  <prl steps="1" in="LB" out="mB" p="0.03"/>
  <all in="mL" out="mM" steps="1"/>
  <all in="m" out="M"/>
  <prl steps="1" in="B L" out="B H" p="0.6"/>
</sequence>
