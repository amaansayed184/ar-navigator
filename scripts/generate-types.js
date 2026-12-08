const fs = require('fs');

const openapi = JSON.parse(fs.readFileSync('./openapi.json', 'utf8'));
const schemas = openapi.components.schemas;
let ts = '';

const typeMap = {
  string: 'string',
  number: 'number',
  integer: 'number',
  boolean: 'boolean',
};

function tsType(prop) {
  if (prop.$ref) {
    return prop.$ref.split('/').pop();
  }
  if (prop.type === 'array') {
    return `${tsType(prop.items)}[]`;
  }
  if (prop.type === 'object' && !prop.properties) {
    return 'any';
  }
  if (prop.type === 'object' && prop.properties) {
    return 'Record<string, any>'; // simplification
  }
  if (typeMap[prop.type]) {
    return typeMap[prop.type];
  }
  if (prop.allOf) {
    return prop.allOf.map((x) => tsType(x)).join(' & ');
  }
  return 'any';
}

for (const [name, schema] of Object.entries(schemas)) {
  if (schema.allOf) {
    ts += `export type ${name} = ${tsType(schema)};\n\n`;
    continue;
  }

  ts += `export interface ${name} {\n`;
  if (schema.properties) {
    for (const [propName, propDef] of Object.entries(schema.properties)) {
      const required = schema.required && schema.required.includes(propName);
      const isNullable = propDef.nullable;

      let typeStr = tsType(propDef);
      if (propDef.enum) {
        typeStr = propDef.enum.map((e) => `'${e}'`).join(' | ');
      }

      const opt = !required ? '?' : '';
      const nullStr = isNullable ? ' | null' : '';
      ts += `  ${propName}${opt}: ${typeStr}${nullStr};\n`;
    }
  }
  ts += `}\n\n`;
}

ts += `
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  has_more: boolean;
}

export interface ApiSuccess<T> {
  success: boolean;
  data: T;
}
`;

if (!fs.existsSync('./types')) {
  fs.mkdirSync('./types');
}
fs.writeFileSync('./types/api.ts', ts);
console.log('types/api.ts generated successfully.');
