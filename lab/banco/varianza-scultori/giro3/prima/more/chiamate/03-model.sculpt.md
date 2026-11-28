# model.sculpt · primo · claude-opus-5-5 · 9 s · 8110 token d'ingresso (7718 in cache), 852 d'uscita, 0 di ragionamento · $0.02

## Richiesta

Sculpt: Cespuglio di more
What it looks like: un rovo basso e folto, coi tralci spinosi e le more nere
Class: bush · box 20 × 20 × 16 voxels · at least 8 tall

## Risposta

<sequence values="BLHDTVrMX" size="20 20 16" symmetry="(xy)" name="Rovo di more">
  <color symbol="L" value="3f6e34" name="foglie"/>
  <color symbol="H" value="6a9a4a" name="foglie chiare"/>
  <color symbol="T" value="6b3a3a" name="tralci"/>
  <color symbol="M" value="2a1430" name="more"/>
  <color symbol="D" value="b03050" name="more acerbe"/>
  <color symbol="V" hidden="True" name="lo spazio del rovo"/>
  <color symbol="r" hidden="True" name="punta di un tralcio"/>
  <color symbol="X" hidden="True" name="spina"/>
  <ellipsoid at="10 10 0" size="19 19 12" color="V"/>
  <box at="10 10 0" size="1 1 1" color="T"/>
  <!-- Canes: several tips from the foot, arching outward and low -->
  <one steps="2" in="V T" out="r T"/>
  <prl steps="1" in="VV *T" out="r* **" p="0.6"/>
  <one steps="5" in="VT" out="rT"/>
  <one steps="45">
    <rule in="Vr" out="rT" p="3"/>
    <rule in="V r" out="r T"/>
    <rule in="V* *r" out="r* *T" p="2"/>
    <rule in="*r V*" out="*T r*" p="0.5"/>
  </one>
  <all in="r" out="T"/>
  <!-- Dense leaves around the canes -->
  <one steps="900" symmetry="(xyz)">
    <rule in="TV" out="TL"/>
    <rule in="LV" out="LL"/>
  </one>
  <all in="V" out="B"/>
  <convolution neighborhood="Moore" steps="2">
    <rule in="B" out="L" values="L" sum="15..26"/>
    <rule in="L" out="B" values="L" sum="1..5"/>
  </convolution>
  <!-- Light tops, berries in clusters among the leaves -->
  <prl steps="1" in="B L" out="B H" p="0.7"/>
  <prl steps="1" in="BL" out="BX" p="0.05"/>
  <all in="XL" out="XM" steps="1"/>
  <prl steps="1" in="X" out="D" p="0.3"/>
  <all in="X" out="M"/>
</sequence>
