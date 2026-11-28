# model.sculpt · primo · claude-opus-5-5 · 10 s · 8110 token d'ingresso (7718 in cache), 924 d'uscita, 0 di ragionamento · $0.02

## Richiesta

Sculpt: Cespuglio di more
What it looks like: un rovo basso e folto, coi tralci spinosi e le more nere
Class: bush · box 20 × 20 × 16 voxels · at least 8 tall

## Risposta

<sequence values="BLHDTVrMm" size="20 20 16" symmetry="(xy)" name="Cespuglio di more">
  <color symbol="L" value="4a7a3a" name="foglie"/>
  <color symbol="H" value="6e9c4e" name="foglie chiare"/>
  <color symbol="D" value="2f5530" name="foglie scure"/>
  <color symbol="T" value="6b3a3a" name="tralci spinosi"/>
  <color symbol="V" hidden="True" name="lo spazio del rovo"/>
  <color symbol="r" hidden="True" name="punta di un tralcio"/>
  <color symbol="M" value="1e1428" name="more"/>
  <color symbol="m" value="8a1e3c" name="more acerbe"/>
  <ellipsoid at="10 10 0" size="19 19 12" color="V"/>
  <box at="10 10 0" size="1 1 1" color="T"/>
  <!-- Canes: several tips arching outwards and low -->
  <one steps="2" in="V T" out="r T"/>
  <prl steps="1" in="VV *T" out="r* **" p="0.6"/>
  <prl steps="1" in="VT" out="rT" p="0.5"/>
  <one steps="45">
    <rule in="Vr" out="rT" p="2"/>
    <rule in="V* *r" out="r* *T"/>
    <rule in="V r" out="r T" p="0.5"/>
  </one>
  <all in="r" out="T"/>
  <!-- Leaves around the canes -->
  <one steps="800" symmetry="(xyz)">
    <rule in="TV" out="TL"/>
    <rule in="LV" out="LL"/>
  </one>
  <all in="V" out="B"/>
  <convolution neighborhood="Moore" steps="2">
    <rule in="B" out="L" values="L" sum="15..26"/>
    <rule in="L" out="B" values="L" sum="1..5"/>
  </convolution>
  <!-- Thorny cane tips poking out of the leaves -->
  <prl steps="1" in="BL" out="BT" p="0.03"/>
  <!-- Blackberries in patches among the leaves -->
  <prl steps="1">
    <rule in="BL" out="BM" p="0.06"/>
    <rule in="B L" out="B M" p="0.04"/>
  </prl>
  <prl steps="1" in="ML" out="*m" p="0.25"/>
  <prl steps="1">
    <rule in="B L" out="B H" p="0.6"/>
    <rule in="L" out="D" p="0.15"/>
  </prl>
</sequence>
