# model.sculpt · primo · claude-opus-5-5 · 12 s · 10571 token d'ingresso (10180 in cache), 1276 d'uscita, 0 di ragionamento · $0.03

## Richiesta

Sculpt: Castagno
What it looks like: un albero dal tronco largo e la chioma tonda
Class: tree · box 40 × 40 × 60 voxels · at least 48 tall

## Risposta

<sequence values="BTGLDhkrVCx" size="40 40 60" symmetry="(xy)" name="Castagno">
  <color symbol="T" value="5e4030" name="tronco"/>
  <color symbol="G" value="6f8f3a" name="foglie"/>
  <color symbol="L" value="9cb85a" name="foglie al sole"/>
  <color symbol="D" value="4a6428" name="foglie in ombra"/>
  <color symbol="h" hidden="True" name="altezze possibili"/>
  <color symbol="k" hidden="True" name="la quota scelta"/>
  <color symbol="r" hidden="True" name="punta che cresce"/>
  <color symbol="V" hidden="True" name="sagoma della chioma"/>
  <color symbol="C" hidden="True" name="ramo che cresce"/>
  <color symbol="x" hidden="True" name="piede senza foglie"/>
  <!-- trunk top height: one between 24 and 31 -->
  <box at="0 0 24" size="1 1 8" color="h"/>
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
    <rule in="B* *r" out="r* *T"/>
  </one>
  <all in="r" out="T"/>
  <all in="k" out="B"/>
  <!-- broad trunk, wider at the foot -->
  <cylinder at="20 20 0" size="6 6 22" color="T" on="B"/>
  <cylinder at="20 20 0" size="8 8 4" color="T" on="B"/>
  <cylinder at="20 20 0" size="11 11 1" color="T" on="B"/>
  <!-- round crown outline, resting on the trunk -->
  <ellipsoid at="20 20 18" size="38 38 41" color="V" on="B"/>
  <box at="20 20 0" size="40 40 20" color="x" on="[BV]"/>
  <!-- branches from the upper trunk -->
  <prl steps="1" in="VT" out="CT" p="0.12"/>
  <one steps="300">
    <rule in="VC" out="CT"/>
    <rule in="VC" out="CT"/>
    <rule in="VC" out="CT"/>
    <rule in="V* *C" out="C* *T"/>
    <rule in="V* *C" out="C* *T"/>
  </one>
  <all in="C" out="T"/>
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
    <rule in="G" out="B" values="B" sum="22..26"/>
  </convolution>
  <prl steps="1">
    <rule in="B G" out="B L" p="0.75"/>
    <rule in="G B" out="D B" p="0.8"/>
  </prl>
</sequence>
