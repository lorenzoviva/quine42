# model.sculpt · primo · claude-opus-5-5 · 13 s · 10571 token d'ingresso (0 in cache), 1486 d'uscita, 0 di ragionamento · $0.08

## Richiesta

Sculpt: Castagno
What it looks like: un albero dal tronco largo e la chioma tonda
Class: tree · box 40 × 40 × 60 voxels · at least 48 tall

## Risposta

<sequence values="BTGLNhkVrxDM" size="40 40 60" symmetry="(xy)" name="Castagno">
  <color symbol="T" value="5e3f28" name="tronco"/>
  <color symbol="G" value="6f8f3a" name="foglie"/>
  <color symbol="L" value="9cb552" name="foglie al sole"/>
  <color symbol="N" value="4a6428" name="foglie in ombra"/>
  <color symbol="M" value="b07a3a" name="ricci"/>
  <color symbol="h" hidden="True" name="altezze possibili"/>
  <color symbol="k" hidden="True" name="la quota scelta"/>
  <color symbol="V" hidden="True" name="sagoma della chioma"/>
  <color symbol="r" hidden="True" name="punta che cresce"/>
  <color symbol="x" hidden="True" name="piede senza foglie"/>
  <color symbol="D" hidden="True" name="radice che cresce"/>
  <!-- Trunk height: 22..29 -->
  <box at="0 0 22" size="1 1 8" color="h"/>
  <one in="h" out="k" steps="1"/>
  <all in="h" out="B"/>
  <all in="kB" out="kk"/>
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
  <!-- Thick trunk widening at the foot -->
  <convolution neighborhood="VonNeumann" steps="2">
    <rule in="B" out="T" values="T" sum="1..6"/>
  </convolution>
  <cylinder at="20 20 0" size="9 9 3" color="T" on="B"/>
  <cylinder at="20 20 0" size="11 11 1" color="T" on="B"/>
  <!-- Roots spreading low -->
  <prl steps="1" in="TB" out="TD" p="0.04"/>
  <all in="D B" out="B *"/>
  <one steps="24" in="DB" out="TD"/>
  <all in="D" out="T"/>
  <!-- Round crown outline, branches inside it -->
  <ellipsoid at="20 20 18" size="38 38 40" color="V" on="B"/>
  <box at="20 20 0" size="40 40 16" color="x" on="[BV]"/>
  <prl steps="1" in="VT" out="rT" p="0.08"/>
  <one steps="260">
    <rule in="Vr" out="rT"/>
    <rule in="Vr" out="rT"/>
    <rule in="Vr" out="rT"/>
    <rule in="V* *r" out="r* *T"/>
    <rule in="V* *r" out="r* *T"/>
  </one>
  <all in="r" out="T"/>
  <!-- Leaves around branches filling the round outline -->
  <all steps="3" symmetry="(xyz)">
    <rule in="TV" out="TG"/>
    <rule in="GV" out="GG"/>
  </all>
  <one steps="9000" symmetry="(xyz)" in="GV" out="GG"/>
  <all in="[Vx]" out="B"/>
  <convolution neighborhood="Moore" steps="2">
    <rule in="G" out="B" values="B" sum="14..26" p="0.4"/>
  </convolution>
  <convolution neighborhood="Moore" steps="3">
    <rule in="G" out="B" values="B" sum="21..26"/>
  </convolution>
  <!-- Burrs among the leaves, few -->
  <prl steps="1" in="B G" out="B M" p="0.02"/>
  <prl steps="1">
    <rule in="B G" out="B L" p="0.7"/>
    <rule in="G B" out="N B" p="0.8"/>
  </prl>
</sequence>
