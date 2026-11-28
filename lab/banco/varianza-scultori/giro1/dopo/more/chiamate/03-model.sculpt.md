# model.sculpt · primo · claude-opus-5-5 · 8 s · 9578 token d'ingresso (9185 in cache), 848 d'uscita, 0 di ragionamento · $0.02

## Richiesta

Sculpt: Cespuglio di more
What it looks like: un rovo basso e folto, coi tralci spinosi e le more nere
Class: bush · box 20 × 20 × 16 voxels · at least 8 tall

## Risposta

<sequence values="BLHDTVrMm" size="20 20 16" symmetry="(xy)" name="Cespuglio di more">
  <color symbol="L" value="3f6b30" name="foglie"/>
  <color symbol="H" value="6a9a48" name="foglie chiare"/>
  <color symbol="D" value="5a2e3a" name="tralci spinosi"/>
  <color symbol="T" value="5a2e3a" name="tralci"/>
  <color symbol="M" value="1c1426" name="more"/>
  <color symbol="m" value="8a1f3a" name="more acerbe"/>
  <color symbol="V" hidden="True" name="lo spazio del rovo"/>
  <color symbol="r" hidden="True" name="punta di un tralcio"/>
  <ellipsoid at="10 10 0" size="19 19 12" color="V"/>
  <box at="10 10 0" size="1 1 1" color="T"/>
  <!-- Canes: arching tips from the collar, many and low -->
  <one steps="2" in="V T" out="r T"/>
  <prl steps="1" in="VV *T" out="r* **" p="0.6"/>
  <one steps="45">
    <rule in="Vr" out="rT"/>
    <rule in="V* *r" out="r* *T"/>
    <rule in="V r" out="r T"/>
  </one>
  <all in="r" out="T"/>
  <!-- Thorny shoots poking out of canes -->
  <prl steps="1" in="TV" out="*D" p="0.08"/>
  <!-- Leaves around the canes -->
  <one steps="900" symmetry="(xyz)">
    <rule in="TV" out="TL"/>
    <rule in="LV" out="LL"/>
  </one>
  <all in="V" out="B"/>
  <convolution neighborhood="Moore" steps="2">
    <rule in="B" out="L" values="L" sum="15..26"/>
    <rule in="L" out="B" values="L" sum="1..5"/>
  </convolution>
  <prl steps="1">
    <rule in="B L" out="B H" p="0.6"/>
  </prl>
  <!-- Berries in clusters on the outer leaves -->
  <prl steps="1" in="BL" out="*M" p="0.04"/>
  <one steps="25" in="ML" out="*M"/>
  <prl steps="1" in="M" out="m" p="0.15"/>
</sequence>
