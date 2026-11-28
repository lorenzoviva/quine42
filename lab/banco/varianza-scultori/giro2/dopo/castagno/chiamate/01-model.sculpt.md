# model.sculpt · primo · claude-opus-5-5 · 24 s · 10572 token d'ingresso (0 in cache), 2287 d'uscita, 0 di ragionamento · $0.10

## Richiesta

Sculpt: Castagno
What it looks like: un albero dal tronco largo e la chioma tonda
Class: tree · box 40 × 40 × 60 voxels · at least 48 tall

## Risposta

```xml
<sequence values="BTFLNhkVrx" size="40 40 60" symmetry="(xy)" name="Castagno">
  <color symbol="T" value="5a3e2b" name="tronco"/>
  <color symbol="F" value="5a8a34" name="foglie"/>
  <color symbol="L" value="86ad4a" name="foglie al sole"/>
  <color symbol="N" value="3a5e2a" name="foglie in ombra"/>
  <color symbol="h" hidden="True" name="altezze possibili del tronco"/>
  <color symbol="k" hidden="True" name="la quota scelta"/>
  <color symbol="V" hidden="True" name="la sagoma tonda"/>
  <color symbol="r" hidden="True" name="ramo che cresce"/>
  <color symbol="x" hidden="True" name="segno di lavoro"/>
  <!-- The height of the trunk: one between 26 and 33 -->
  <box at="0 0 26" size="1 1 8" color="h"/>
  <one in="h" out="k" steps="1"/>
  <all in="h" out="B"/>
  <all in="kB" out="kk"/>
  <!-- The trunk rises, bending now and then -->
  <box at="20 20 0" size="1 1 1" color="r"/>
  <one steps="40">
    <rule in="B r" out="r T"/>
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
  <!-- A wide trunk: thicken it, flare the foot -->
  <all in="TB" out="TT" steps="2"/>
  <cylinder at="20 20 0" size="11 11 2" color="T" on="B"/>
  <cylinder at="20 20 2" size="9 9 3" color="T" on="B"/>
  <one in="TB" out="TT" steps="30">
  </one>
  <!-- The round crown outline, resting on the trunk -->
  <ellipsoid at="20 20 22" size="38 38 37" color="V" on="B"/>
  <prl steps="1" in="VT" out="rT" p="0.04"/>
  <one steps="320">
    <rule in="Vr" out="rT"/>
    <rule in="Vr" out="rT"/>
    <rule in="Vr" out="rT"/>
    <rule in="Vr" out="rT"/>
    <rule in="V* *r" out="r* *T"/>
    <rule in="V* *r" out="r* *T"/>
    <rule in="V r" out="r T"/>
  </one>
  <all in="r" out="T"/>
  <!-- Leaves around the branches, inside the outline -->
  <all steps="2" symmetry="(xyz)">
    <rule in="TV" out="TF"/>
    <rule in="FV" out="FF"/>
  </all>
  <one steps="9000" symmetry="(xyz)" in="FV" out="FF"/>
  <prl steps="1" symmetry="(xyz)" in="FV" out="FF" p="0.5"/>
  <all in="V" out="B"/>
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
</sequence>
```
