# model.sculpt · primo · claude-opus-5-5 · 9 s · 9577 token d'ingresso (9185 in cache), 884 d'uscita, 0 di ragionamento · $0.02

## Richiesta

Sculpt: Cespuglio di more
What it looks like: un rovo basso e folto, coi tralci spinosi e le more nere
Class: bush · box 20 × 20 × 16 voxels · at least 8 tall

## Risposta

<sequence values="BLHDTVrMX" size="20 20 16" symmetry="(xy)" name="Cespuglio di more">
  <color symbol="L" value="3f6b33" name="foglie"/>
  <color symbol="H" value="5f9142" name="foglie chiare"/>
  <color symbol="D" value="294a26" name="foglie scure"/>
  <color symbol="T" value="6b3a3a" name="tralci"/>
  <color symbol="M" value="1c1426" name="more"/>
  <color symbol="V" hidden="True" name="lo spazio del rovo"/>
  <color symbol="r" hidden="True" name="punta di un tralcio"/>
  <color symbol="X" hidden="True" name="segno"/>
  <!-- low, wide space: a bramble is squat -->
  <ellipsoid at="10 10 0" size="19 19 11" color="V"/>
  <box at="10 10 0" size="1 1 1" color="T"/>
  <!-- canes: several tips arching outward and low -->
  <one steps="2" in="V T" out="r T"/>
  <prl steps="1" in="VV *T" out="r* **" p="0.6"/>
  <one steps="45">
    <rule in="Vr" out="rT"/>
    <rule in="Vr" out="rT"/>
    <rule in="V r" out="r T"/>
    <rule in="V* *r" out="r* *T"/>
  </one>
  <all in="r" out="T"/>
  <!-- leaves around the canes, dense -->
  <one steps="900" symmetry="(xyz)">
    <rule in="TV" out="TL"/>
    <rule in="LV" out="LL"/>
  </one>
  <all in="V" out="B"/>
  <convolution neighborhood="Moore" steps="2">
    <rule in="B" out="L" values="L" sum="15..26"/>
    <rule in="L" out="B" values="L" sum="1..5"/>
  </convolution>
  <!-- light on top, a few dark patches -->
  <prl steps="1">
    <rule in="B L" out="B H" p="0.6"/>
  </prl>
  <prl steps="1" in="L" out="D" p="0.15"/>
  <!-- berries: small clusters on the outer leaves -->
  <prl steps="1" in="HB" out="X*" p="0.04"/>
  <prl steps="1" in="LB" out="X*" p="0.03"/>
  <all in="X" out="M"/>
  <one steps="12" in="ML" out="*M"/>
</sequence>
