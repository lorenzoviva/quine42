# model.sculpt · primo · claude-opus-5-5 · 19 s · 9105 token d'ingresso (8713 in cache), 2065 d'uscita, 0 di ragionamento · $0.05

## Richiesta

Sculpt: Castagno
What it looks like: un albero dal tronco largo e la chioma tonda
Class: tree · box 40 × 40 × 60 voxels · at least 48 tall

## Risposta

```xml
<sequence values="BTFLNhkVrxy" size="40 40 60" symmetry="(xy)" name="Castagno">
  <color symbol="T" value="5a3d28" name="tronco"/>
  <color symbol="F" value="6f9a3c" name="foglie"/>
  <color symbol="L" value="93b957" name="foglie al sole"/>
  <color symbol="N" value="4c7330" name="foglie in ombra"/>
  <color symbol="y" value="c9b84a" name="ricci"/>
  <color symbol="h" hidden="True" name="altezze possibili del tronco"/>
  <color symbol="k" hidden="True" name="la quota scelta"/>
  <color symbol="V" hidden="True" name="la sagoma tonda"/>
  <color symbol="r" hidden="True" name="ramo che cresce"/>
  <color symbol="x" hidden="True" name="il piede, senza foglie"/>
  <!-- The height of the trunk: one between 30 and 37 -->
  <box at="0 0 30" size="1 1 8" color="h"/>
  <one in="h" out="k" steps="1"/>
  <all in="h" out="B"/>
  <all in="kB" out="kk"/>
  <!-- The trunk rises, leaning a little -->
  <box at="20 20 0" size="1 1 1" color="r"/>
  <one steps="45">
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
  <!-- A broad trunk, wider at the foot, roots on the ground -->
  <cylinder at="20 20 0" size="6 6 22" color="T" on="B"/>
  <cylinder at="20 20 0" size="8 8 5" color="T" on="B"/>
  <cylinder at="20 20 0" size="10 10 2" color="T" on="B"/>
  <prl steps="1" in="TBB" out="TTT" p="0.15"/>
  <!-- The round crown outline and the branches inside it -->
  <ellipsoid at="20 20 21" size="38 38 36" color="V" on="B"/>
  <box at="20 20 0" size="40 40 20" color="x" on="[BV]"/>
  <prl steps="1" in="VT" out="rT" p="0.08"/>
  <one steps="380">
    <rule in="Vr" out="rT"/>
    <rule in="Vr" out="rT"/>
    <rule in="Vr" out="rT"/>
    <rule in="Vr" out="rT"/>
    <rule in="Vr" out="rT"/>
    <rule in="V* *r" out="r* *T"/>
    <rule in="V* *r" out="r* *T"/>
    <rule in="V* *r" out="r* *T"/>
  </one>
  <all in="r" out="T"/>
  <!-- The leaves around the wood, filling the round crown -->
  <all steps="3" symmetry="(xyz)">
    <rule in="TV" out="TF"/>
    <rule in="FV" out="FF"/>
  </all>
  <one steps="9000" symmetry="(xyz)" in="FV" out="FF"/>
  <prl steps="1" symmetry="(xyz)" in="FV" out="FF" p="0.5"/>
  <all in="[Vx]" out="B"/>
  <convolution neighborhood="Moore" steps="2">
    <rule in="F" out="B" values="B" sum="15..26" p="0.4"/>
  </convolution>
  <convolution neighborhood="Moore" steps="3">
    <rule in="F" out="B" values="B" sum="22..26"/>
  </convolution>
  <!-- Burrs in a few patches among the leaves -->
  <prl steps="1" in="FB" out="yB" p="0.012"/>
  <prl steps="1">
    <rule in="B F" out="B L" p="0.75"/>
    <rule in="F B" out="N B" p="0.8"/>
  </prl>
</sequence>
```
