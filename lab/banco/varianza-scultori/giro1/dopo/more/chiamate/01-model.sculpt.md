# model.sculpt · primo · claude-opus-5-5 · 8 s · 9577 token d'ingresso (0 in cache), 767 d'uscita, 0 di ragionamento · $0.06

## Richiesta

Sculpt: Cespuglio di more
What it looks like: un rovo basso e folto, coi tralci spinosi e le more nere
Class: bush · box 20 × 20 × 16 voxels · at least 8 tall

## Risposta

<sequence values="BLHDTVrK" size="20 20 16" symmetry="(xy)" name="Cespuglio di more">
  <color symbol="L" value="4a7a3a" name="foglie"/>
  <color symbol="H" value="6e9a4e" name="foglie chiare"/>
  <color symbol="D" value="2e5230" name="foglie scure"/>
  <color symbol="T" value="6a3a3a" name="tralci"/>
  <color symbol="K" value="1e1428" name="more"/>
  <color symbol="V" hidden="True" name="lo spazio del rovo"/>
  <color symbol="r" hidden="True" name="punta di un tralcio"/>
  <ellipsoid at="10 10 0" size="19 19 11" color="V"/>
  <box at="10 10 0" size="1 1 1" color="T"/>
  <!-- Canes: several tips arching outward and low -->
  <one steps="4" in="V T" out="r T"/>
  <prl steps="1" in="VV *T" out="r* **" p="0.6"/>
  <one steps="45">
    <rule in="Vr" out="rT"/>
    <rule in="V* *r" out="r* *T"/>
    <rule in="V r" out="r T"/>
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
  <!-- Berries in small clusters on the outer leaves -->
  <prl steps="1" in="B L" out="B K" p="0.04"/>
  <prl steps="1" in="BL" out="BK" p="0.03"/>
  <prl steps="1">
    <rule in="B L" out="B H" p="0.6"/>
    <rule in="L" out="D" p="0.15"/>
  </prl>
</sequence>
