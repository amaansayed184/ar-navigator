const fs = require('fs');

const openapi = JSON.parse(fs.readFileSync('./openapi.json', 'utf8'));
const schemas = openapi.components.schemas;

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

const domainMap = {
  User: 'user',
  UserPreferences: 'user',
  UserReputation: 'user',
  PublicProfile: 'user',
  UpdateProfileRequest: 'user',
  UpsertPreferencesRequest: 'user',
  UpdateReputationRequest: 'user',

  Place: 'place',
  PlaceMetadata: 'place',
  CreatePlaceRequest: 'place',
  UpdatePlaceRequest: 'place',
  UpdatePlaceMetadataRequest: 'place',
  PlaceThemeResponse: 'place',
  LinkThemeRequest: 'place',
  UpdateThemeStrengthRequest: 'place',
  LinkFacilityRequest: 'place',
  PlaceTransportResponse: 'place',
  LinkTransportRequest: 'place',
  UpdateTransportLinkRequest: 'place',
  CreateVisitedPlaceRequest: 'place',
  UpdateVisitedPlaceRequest: 'place',
  CreateSavedPlaceRequest: 'place',
  UpdateSavedPlaceRequest: 'place',
  SavedStatusResponse: 'place',

  TransportHub: 'transport',
  CreateTransportHubRequest: 'transport',
  UpdateTransportHubRequest: 'transport',
  TransportRequest: 'transport',
  BestTransportQuery: 'transport',
  TransportLeg: 'transport',
  TransportStrategy: 'transport',
  TransportMode: 'transport',
  CreateTransportModeRequest: 'transport',
  UpdateTransportModeRequest: 'transport',
  RouteCache: 'transport',
  HubRouteCache: 'transport',

  ItineraryStop: 'recommendation',
  ItineraryTransportLeg: 'recommendation',
  ItineraryCosts: 'recommendation',
  ItineraryEngineResponse: 'recommendation',
  AiPlanRequest: 'recommendation',
  AiRecommendRequest: 'recommendation',
  AiRefineRequest: 'recommendation',
  AiPlanResponse: 'recommendation',
  AiRecommendResponse: 'recommendation',
  CreateItineraryRequest: 'recommendation',
  UpdateItineraryRequest: 'recommendation',
  UpdateItineraryStatusRequest: 'recommendation',
  AddItineraryPlaceRequest: 'recommendation',
  UpdateItineraryPlaceRequest: 'recommendation',

  Theme: 'meta',
  CreateThemeRequest: 'meta',
  UpdateThemeRequest: 'meta',
  Category: 'meta',
  CreateCategoryRequest: 'meta',
  UpdateCategoryRequest: 'meta',
  Area: 'meta',
  CreateAreaRequest: 'meta',
  UpdateAreaRequest: 'meta',
  Facility: 'meta',
  CreateFacilityRequest: 'meta',
  UpdateFacilityRequest: 'meta',

  CreateEventRequest: 'community',
  CreateReviewRequest: 'community',
  UpdateReviewRequest: 'community',
  Review: 'community', // Manual addition will be handled below
  CastThemeVoteRequest: 'community',
  CreateSuggestionRequest: 'community',
  UpdateSuggestionStatusRequest: 'community',
  CreateStoryRequest: 'community',
  UpdateStoryRequest: 'community',
  PublishStoryRequest: 'community',
  CreateMediaRequest: 'community',
  UpdateMediaRequest: 'community',
};

const domains = {
  user: '',
  place: `import { Theme, TransportHub } from './api';\n\n`, // cross imports handled loosely via api.ts
  transport: '',
  recommendation: `import { Place } from './api';\n\n`,
  meta: '',
  community: '',
  common: '',
};

// Manually add Review schema
schemas.Review = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    place_id: { type: 'string' },
    user_id: { type: 'string' },
    rating: { type: 'number' },
    review: { type: 'string', nullable: true },
    created_at: { type: 'string' },
    updated_at: { type: 'string' },
  },
  required: ['id', 'place_id', 'user_id', 'rating', 'created_at', 'updated_at'],
};
domainMap.Review = 'community';

for (const [name, schema] of Object.entries(schemas)) {
  const domain = domainMap[name] || 'common';

  if (schema.allOf) {
    domains[domain] += `export type ${name} = ${tsType(schema)};\n\n`;
    continue;
  }

  domains[domain] += `export interface ${name} {\n`;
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
      domains[domain] += `  ${propName}${opt}: ${typeStr}${nullStr};\n`;
    }
  }
  domains[domain] += `}\n\n`;
}

domains.common += `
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

for (const [domain, content] of Object.entries(domains)) {
  // Strip the import hacks as we'll just import from shared domain files if necessary, or just skip it and let ESLint complain and fix it.
  // Actually, fixing imports between them can be annoying. A better way: import everything needed from './api' doesn't work if they are barrel exported.
  fs.writeFileSync(`./types/${domain}.ts`, content);
}

// Generate api.ts as a barrel file
let apiBarrel = '';
for (const domain of Object.keys(domains)) {
  apiBarrel += `export * from './${domain}';\n`;
}
fs.writeFileSync('./types/api.ts', apiBarrel);

// Now fix up the cross imports
// place.ts uses Theme, TransportHub
const placeImports = `import { Theme } from './meta';\nimport { TransportHub } from './transport';\n\n`;
fs.writeFileSync('./types/place.ts', placeImports + domains.place);

// recommendation.ts uses Place
const recImports = `import { Place } from './place';\n\n`;
fs.writeFileSync('./types/recommendation.ts', recImports + domains.recommendation);

console.log('Types split successfully into domain files.');
