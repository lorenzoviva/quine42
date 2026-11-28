# model.sculpt · primo · claude-opus-5-5 · 19 s · 10572 token d'ingresso (10180 in cache), 1813 d'uscita, 0 di ragionamento · $0.04

## Richiesta

Sculpt: Castagno
What it looks like: un albero dal tronco largo e la chioma tonda
Class: tree · box 40 × 40 × 60 voxels · at least 48 tall

## Risposta

```xml
<sequence values="BTFLNYhrVx" size="40 40 60" symmetry="(xy)" name="Castagno">
  <color symbol="T" value="5a3d26" name="tronco"/>
  <color symbol="F" value="5e8a3a" name="foglie"/>
  <color symbol="L" value="86ad52" name="foglie al sole"/>
  <color symbol="N" value="3f6130" name="foglie in ombra"/>
  <color symbol="Y" value="c9a24a" name="ricci"/>
  <color symbol="h" hidden="True" name="altezze possibili"/>
  <color symbol="r" hidden="True" name="punta che cresce"/>
  <color symbol="V" hidden="True" name="sagoma della chioma"/>
  <color symbol="x" hidden="True" name="terra delle radici"/>
  <!-- Wide trunk and foot -->
  <cylinder at="20 20 0" size="9 9 3" color="T"/>
  <cylinder at="20 20 0" size="6 6 20" color="T" on="B"/>
  <!-- Roots spread on the ground -->
  <box at="20 20 0" size="18 18 1" color="x" on="B"/>
  <one in="Tx" out="TT" steps="22"/>
  <all in="x" out="B"/>
  <!-- The leader rises leaning now and then -->
  <box at="20 20 20" size="1 1 1" color="r"/>
  <one steps="14">
    <rule in="B r" out="r T"/>
    <rule in="B r" out="r T"/>
    <rule in="B r" out="r T"/>
    <rule in="B* *r" out="r* *T"/>
  </one>
  <all in="r" out="T"/>
  <!-- Round crown outline, its base below the trunk top -->
  <ellipsoid at="20 20 20" size="38 38 38" color="V" on="B"/>
  <prl steps="1" in="VT" out="rT" p="0.05"/>
  <one steps="320">
    <rule in="Vr" out="rT"/>
    <rule in="Vr" out="rT"/>
    <rule in="V* *r" out="r* *T"/>
    <rule in="V* *r" out="r* *T"/>
  </one>
  <all in="r" out="T"/>
  <!-- Leaves around the branches -->
  <all steps="3" symmetry="(xyz)">
    <rule in="TV" out="TF"/>
    <rule in="FV" out="FF"/>
  </all>
  <one steps="5000" symmetry="(xyz)" in="FV" out="FF"/>
  <all in="V" out="B"/>
  <convolution neighborhood="Moore" steps="2">
    <rule in="F" out="B" values="B" sum="14..26" p="0.4"/>
  </convolution>
  <convolution neighborhood="Moore" steps="3">
    <rule in="F" out="B" values="B" sum="22..26"/>
  </convolution>
  <!-- Burrs among the leaves, then light bands -->
  <prl steps="1" in="B F" out="B Y" p="0.012"/>
  <prl steps="1">
    <rule in="B F" out="B L" p="0.75"/>
    <rule in="F B" out="N B" p="0.8"/>
  </prl>
</sequence>
```
