# model.sculpt · primo · claude-opus-5-5 · 12 s · 9107 token d'ingresso (8713 in cache), 1364 d'uscita, 0 di ragionamento · $0.03

## Richiesta

Sculpt: Castagno
What it looks like: un albero dal tronco largo e la chioma tonda
Class: tree · box 40 × 40 × 60 voxels · at least 48 tall

## Risposta

<sequence values="BTGLNhkVrxC" size="40 40 60" symmetry="(xy)" name="Castagno">
  <color symbol="T" value="5e3f28" name="tronco"/>
  <color symbol="G" value="6f8f3a" name="foglie"/>
  <color symbol="L" value="9bb85a" name="foglie al sole"/>
  <color symbol="N" value="4a6328" name="foglie in ombra"/>
  <color symbol="C" value="c9a24a" name="ricci"/>
  <color symbol="h" hidden="True" name="altezze possibili della chioma"/>
  <color symbol="k" hidden="True" name="la quota scelta"/>
  <color symbol="V" hidden="True" name="la sagoma tonda"/>
  <color symbol="r" hidden="True" name="ramo che cresce"/>
  <color symbol="x" hidden="True" name="il piede, senza foglie"/>
  <!-- Trunk height: chosen by the seed -->
  <box at="0 0 22" size="1 1 8" color="h"/>
  <one in="h" out="k" steps="1"/>
  <all in="h" out="B"/>
  <all in="kB" out="kk"/>
  <!-- Wide trunk: a 3x3 core rising -->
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
  <all in="TB" out="*T" steps="1"/>
  <cylinder at="20 20 0" size="9 9 3" color="T" on="B"/>
  <cylinder at="20 20 0" size="13 13 1" color="T" on="B"/>
  <!-- Round crown outline, its base below the trunk top -->
  <ellipsoid at="20 20 16" size="38 38 42" color="V" on="B"/>
  <box at="20 20 0" size="40 40 15" color="x" on="[BV]"/>
  <!-- Branches spreading out and up -->
  <prl steps="1" in="VT" out="rT" p="0.08"/>
  <one steps="500">
    <rule in="Vr" out="rT"/>
    <rule in="Vr" out="rT"/>
    <rule in="Vr" out="rT"/>
    <rule in="V* *r" out="r* *T"/>
    <rule in="V* *r" out="r* *T"/>
  </one>
  <all in="r" out="T"/>
  <!-- Leaves around wood, filling the round outline -->
  <all steps="2" symmetry="(xyz)">
    <rule in="TV" out="TG"/>
    <rule in="GV" out="GG"/>
  </all>
  <one steps="9000" symmetry="(xyz)" in="GV" out="GG"/>
  <all in="[Vx]" out="B"/>
  <convolution neighborhood="Moore" steps="2">
    <rule in="G" out="B" values="B" sum="15..26" p="0.4"/>
  </convolution>
  <convolution neighborhood="Moore" steps="3">
    <rule in="G" out="B" values="B" sum="22..26"/>
  </convolution>
  <!-- Burrs in patches among the leaves -->
  <prl steps="1" in="B G" out="B C" p="0.015"/>
  <prl steps="1">
    <rule in="B G" out="B L" p="0.75"/>
    <rule in="G B" out="N B" p="0.8"/>
  </prl>
</sequence>
