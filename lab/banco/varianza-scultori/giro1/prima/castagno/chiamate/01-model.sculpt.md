# model.sculpt · primo · claude-opus-5-5 · 12 s · 9104 token d'ingresso (0 in cache), 1425 d'uscita, 0 di ragionamento · $0.07

## Richiesta

Sculpt: Castagno
What it looks like: un albero dal tronco largo e la chioma tonda
Class: tree · box 40 × 40 × 60 voxels · at least 48 tall

## Risposta

<sequence values="BTFLNhkVrxG" size="40 40 60" symmetry="(xy)" name="Castagno">
  <color symbol="T" value="5a3d26" name="tronco"/>
  <color symbol="F" value="6f9a3e" name="foglie"/>
  <color symbol="L" value="9cc45a" name="foglie al sole"/>
  <color symbol="N" value="4a6e2c" name="foglie in ombra"/>
  <color symbol="G" value="8a5a2b" name="ricci"/>
  <color symbol="h" hidden="True" name="altezze possibili della chioma"/>
  <color symbol="k" hidden="True" name="la quota scelta"/>
  <color symbol="V" hidden="True" name="la sagoma tonda"/>
  <color symbol="r" hidden="True" name="ramo che cresce"/>
  <color symbol="x" hidden="True" name="il piede, senza foglie"/>
  <!-- Height the trunk reaches: one between 24 and 31 -->
  <box at="0 0 24" size="1 1 8" color="h"/>
  <one in="h" out="k" steps="1"/>
  <all in="h" out="B"/>
  <all in="kB" out="kk"/>
  <!-- Thick trunk rising with a slight lean -->
  <box at="20 20 0" size="1 1 1" color="r"/>
  <one steps="40">
    <rule in="B r" out="r T"/>
    <rule in="B r" out="r T"/>
    <rule in="B r" out="r T"/>
    <rule in="B r" out="r T"/>
    <rule in="B r" out="r T"/>
    <rule in="B r" out="r T"/>
    <rule in="B r" out="r T"/>
    <rule in="B* *r" out="r* *T"/>
  </one>
  <all in="r" out="T"/>
  <all in="k" out="B"/>
  <all steps="2" symmetry="(xy)" in="TB" out="TT"/>
  <cylinder at="20 20 0" size="9 9 3" color="T" on="B"/>
  <cylinder at="20 20 3" size="7 7 4" color="T" on="B"/>
  <!-- Round crown outline, resting low on the trunk -->
  <ellipsoid at="20 20 16" size="38 38 43" color="V" on="B"/>
  <box at="20 20 0" size="40 40 17" color="x" on="[BV]"/>
  <!-- Branches spread from the upper trunk -->
  <prl steps="1" in="VT" out="rT" p="0.08"/>
  <one steps="300">
    <rule in="Vr" out="rT"/>
    <rule in="Vr" out="rT"/>
    <rule in="Vr" out="rT"/>
    <rule in="V* *r" out="r* *T"/>
    <rule in="V* *r" out="r* *T"/>
  </one>
  <all in="r" out="T"/>
  <!-- Leaves around the wood, filling the round outline -->
  <all steps="2" symmetry="(xyz)">
    <rule in="TV" out="TF"/>
    <rule in="FV" out="FF"/>
  </all>
  <one steps="4000" symmetry="(xyz)" in="FV" out="FF"/>
  <prl steps="1" symmetry="(xyz)" in="FV" out="FF" p="0.5"/>
  <all in="[Vx]" out="B"/>
  <convolution neighborhood="Moore" steps="2">
    <rule in="F" out="B" values="B" sum="14..26" p="0.4"/>
  </convolution>
  <convolution neighborhood="Moore" steps="3">
    <rule in="F" out="B" values="B" sum="22..26"/>
  </convolution>
  <!-- Burrs in small patches among the leaves -->
  <prl steps="1" in="FB" out="GB" p="0.012"/>
  <prl steps="1">
    <rule in="B F" out="B L" p="0.7"/>
    <rule in="F B" out="N B" p="0.8"/>
  </prl>
</sequence>
