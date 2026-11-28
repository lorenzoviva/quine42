# model.sculpt · primo · claude-opus-5-5 · 13 s · 10572 token d'ingresso (10180 in cache), 1341 d'uscita, 0 di ragionamento · $0.03

## Richiesta

Sculpt: Castagno
What it looks like: un albero dal tronco largo e la chioma tonda
Class: tree · box 40 × 40 × 60 voxels · at least 48 tall

## Risposta

<sequence values="BTGLNhkVrxS" size="40 40 60" symmetry="(xy)" name="Castagno">
  <color symbol="T" value="5e4030" name="tronco"/>
  <color symbol="G" value="6f8f3a" name="foglie"/>
  <color symbol="L" value="9fbf5a" name="foglie al sole"/>
  <color symbol="N" value="4a6a2a" name="foglie in ombra"/>
  <color symbol="h" hidden="True" name="altezze possibili della cima"/>
  <color symbol="k" hidden="True" name="la quota scelta"/>
  <color symbol="V" hidden="True" name="la sagoma della chioma"/>
  <color symbol="r" hidden="True" name="ramo che cresce"/>
  <color symbol="x" hidden="True" name="il piede, senza foglie"/>
  <color symbol="S" hidden="True" name="la base della chioma"/>
  <!-- Trunk height: between 20 and 28 -->
  <box at="0 0 20" size="1 1 9" color="h"/>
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
    <rule in="B r" out="r T"/>
    <rule in="B* *r" out="r* *T"/>
  </one>
  <all in="r" out="T"/>
  <all in="k" out="B"/>
  <all steps="2" in="TB" out="TT"/>
  <cylinder at="20 20 0" size="8 8 4" color="T" on="B"/>
  <cylinder at="20 20 0" size="11 11 1" color="T" on="B"/>
  <!-- Round crown outline, resting on the upper trunk -->
  <ellipsoid at="20 20 16" size="38 38 44" color="V" on="B"/>
  <box at="20 20 0" size="40 40 18" color="x" on="[BV]"/>
  <!-- Branches reaching out and up from the trunk -->
  <prl steps="1" in="VT" out="rT" p="0.12"/>
  <one steps="500">
    <rule in="Vr" out="rT"/>
    <rule in="Vr" out="rT"/>
    <rule in="Vr" out="rT"/>
    <rule in="V* *r" out="r* *T"/>
    <rule in="V* *r" out="r* *T"/>
  </one>
  <all in="r" out="T"/>
  <!-- Leaves around branches, filling the round outline -->
  <all steps="3" symmetry="(xyz)">
    <rule in="TV" out="TG"/>
    <rule in="GV" out="GG"/>
  </all>
  <one steps="9000" symmetry="(xyz)" in="GV" out="GG"/>
  <all in="[Vx]" out="B"/>
  <convolution neighborhood="Moore" steps="2">
    <rule in="G" out="B" values="B" sum="12..26" p="0.5"/>
  </convolution>
  <convolution neighborhood="Moore" steps="3">
    <rule in="G" out="B" values="B" sum="21..26"/>
  </convolution>
  <prl steps="1">
    <rule in="B G" out="B L" p="0.8"/>
    <rule in="G B" out="N B" p="0.8"/>
  </prl>
</sequence>
