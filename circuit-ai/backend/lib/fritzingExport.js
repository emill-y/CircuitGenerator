/**
 * Exports our circuit JSON to a Fritzing-compatible .fzz (which is a ZIP
 * containing an .fz XML file). We generate the XML here; zipping can be
 * done with the 'archiver' npm package if needed.
 */

const FRITZING_PART_IDS = {
    resistor: "ResistorModuleID",
    capacitor: "CapacitorModuleID",
    led: "LEDModuleID",
    diode: "DiodeModuleID",
    npn: "NPN_TransistorModuleID",
    pnp: "PNP_TransistorModuleID",
    vsource: "BatteryModuleID",
    ground: "GroundModuleID",
  };
  
  export function generateFritzingXML(circuitJson) {
    const { components, layout = {} } = circuitJson;
  
    // Auto-layout if no positions provided
    const positioned = assignPositions(components, layout);
  
    const instances = positioned
      .map((comp, i) => fritzingInstance(comp, i))
      .join("\n");
  
    const connections = generateConnections(components);
  
    return `<?xml version='1.0' encoding='UTF-8'?>
  <module fritzingVersion="0.9.10">
    <title>AI Generated Circuit</title>
    <date>${new Date().toISOString()}</date>
    <author>Circuit AI</author>
    <instances>
  ${instances}
    </instances>
    <connections>
  ${connections}
    </connections>
  </module>`;
  }
  
  function assignPositions(components, existingLayout) {
    const GRID = 80; // pixels
    const COLS = 5;
    return components.map((comp, i) => ({
      ...comp,
      x: existingLayout[comp.id]?.x ?? (i % COLS) * GRID + 50,
      y: existingLayout[comp.id]?.y ?? Math.floor(i / COLS) * GRID + 50,
    }));
  }
  
  function fritzingInstance(comp, index) {
    const moduleId = FRITZING_PART_IDS[comp.type] || "GenericICModuleID";
    const label = comp.id;
    const props = componentProps(comp);
  
    return `    <instance moduleIdRef="${moduleId}" modelIndex="${index}" path=":${moduleId}">
        <title>${label}</title>
        <views>
          <schematicView>
            <geometry x="${comp.x}" y="${comp.y}" z="${index}" transform="1,0,0,0,1,0,0,0,1"/>
          </schematicView>
        </views>
        <properties>
  ${props}
        </properties>
      </instance>`;
  }
  
  function componentProps(comp) {
    const props = [];
    if (comp.value) props.push(`        <property name="resistance">${comp.value}</property>`);
    if (comp.model) props.push(`        <property name="model">${comp.model}</property>`);
    return props.join("\n");
  }
  
  function generateConnections(components) {
    // Build a node→[{compId, pinIndex}] map
    const nodeMap = {};
    components.forEach((comp) => {
      comp.nodes.forEach((node, pinIdx) => {
        if (node === "0") return; // ground is implicit
        if (!nodeMap[node]) nodeMap[node] = [];
        nodeMap[node].push({ compId: comp.id, pin: pinIdx });
      });
    });
  
    const connLines = [];
    Object.entries(nodeMap).forEach(([node, pins]) => {
      if (pins.length < 2) return;
      for (let i = 1; i < pins.length; i++) {
        connLines.push(`    <connection>
        <connects>
          <connect moduleIdRef="${pins[0].compId}" connectorIndex="${pins[0].pin}"/>
          <connect moduleIdRef="${pins[i].compId}" connectorIndex="${pins[i].pin}"/>
        </connects>
      </connection>`);
      }
    });
  
    return connLines.join("\n");
  }