# model.sculpt · primo · claude-opus-5-5 · 13 s · 9104 token d'ingresso (8713 in cache), 1400 d'uscita, 0 di ragionamento · $0.03

## Richiesta

Sculpt: Castagno
What it looks like: un albero dal tronco largo e la chioma tonda
Class: tree · box 40 × 40 × 60 voxels · at least 48 tall

## Risposta

<sequence values="BTFLNhkVrxR" size="40 40 60" symmetry="(xy)" name="Castagno">
  <color symbol="T" value="5a3d26" name="tronco"/>
  <color symbol="F" value="5f8a3a" name="foglie"/>
  <color symbol="L" value="8fb85a" name="foglie al sole"/>
  <color symbol="N" value="3e6128" name="foglie in ombra"/>
  <color symbol="R" value="c08a3e" name="ricci"/>
  <color symbol="h" hidden="True" name="altezze possibili del tronco"/>
  <color symbol="k" hidden="True" name="la quota scelta"/>
  <color symbol="V" hidden="True" name="la sagoma della chioma"/>
  <color symbol="r" hidden="True" name="ramo che cresce"/>
  <color symbol="x" hidden="True" name="il piede, senza foglie"/>
  <!-- trunk height: one between 22 and 29 -->
  <box at="0 0 22" size="1 1 8" color="h"/>
  <one in="h" out="k" steps="1"/>
  <all in="h" out="B"/>
  <all in="kB" out="kk"/>
  <!-- thick trunk rising and leaning a little -->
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
  <all steps="2" in="TB" out="TT"/>
  <cylinder at="20 20 0" size="9 9 3" color="T" on="B"/>
  <cylinder at="20 20 0" size="13 13 1" color="T" on="B"/>
  <!-- round crown outline, resting on the trunk -->
  <ellipsoid at="20 20 18" size="38 38 40" color="V" on="B"/>
  <box at="20 20 0" size="40 40 20" color="x" on="[BV]"/>
  <!-- branches spreading from the upper trunk -->
  <prl steps="1" in="VT" out="rT" p="0.08"/>
  <one steps="300">
    <rule in="Vr" out="rT"/>
    <rule in="Vr" out="rT"/>
    <rule in="Vr" out="rT"/>
    <rule in="V* *r" out="r* *T"/>
    <rule in="V* *r" out="r* *T"/>
  </one>
  <all in="r" out="T"/>
  <!-- leaves around the wood, inside the outline -->
  <all steps="2" symmetry="(xyz)">
    <rule in="TV" out="TF"/>
    <rule in="FV" out="FF"/>
  </all>
  <one steps="9000" symmetry="(xyz)" in="FV" out="FF"/>
  <prl steps="1" symmetry="(xyz)" in="FV" out="FF" p="0.5"/>
  <all in="[Vx]" out="B"/>
  <convolution neighborhood="Moore" steps="2">
    <rule in="F" out="B" values="B" sum="14..26" p="0.4"/>
  </convolution>
  <convolution neighborhood="Moore" steps="3">
    <rule in="F" out="B" values="B" sum="22..26"/>
  </convolution>
  <prl steps="1">
    <rule in="B F" out="B L" p="0.7"/>
    <rule in="F B" out="N B" p="0.8"/>
  </prl>
  <!-- a few burrs among the leaves -->
  <prl steps="1" in="BL" out="BR" p="0.015"/>
</sequence>
