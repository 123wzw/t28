interface ParsedField {
  name: string
  type: string
  args: ParsedArg[]
  directives: string[]
}

interface ParsedArg {
  name: string
  type: string
  defaultValue?: string
}

interface ParsedType {
  name: string
  kind: 'OBJECT' | 'INPUT_OBJECT' | 'INTERFACE' | 'ENUM' | 'UNION' | 'SCALAR'
  fields: ParsedField[]
  values: string[]
  memberTypes: string[]
  directives: string[]
}

interface ParsedSchema {
  types: Map<string, ParsedType>
}

function parseDirectives(text: string): string[] {
  const directiveRegex = /@\w+(\([^)]*\))?/g
  const results: string[] = []
  let match
  while ((match = directiveRegex.exec(text)) !== null) {
    results.push(match[0].trim())
  }
  return results
}

function parseArgs(text: string): ParsedArg[] {
  if (!text) return []
  const args: ParsedArg[] = []
  let depth = 0
  let current = ''
  for (const ch of text) {
    if (ch === '(' || ch === '{' || ch === '[') depth++
    else if (ch === ')' || ch === '}' || ch === ']') depth--
    if (ch === ',' && depth === 0) {
      const arg = parseSingleArg(current.trim())
      if (arg) args.push(arg)
      current = ''
    } else {
      current += ch
    }
  }
  const arg = parseSingleArg(current.trim())
  if (arg) args.push(arg)
  return args
}

function parseSingleArg(text: string): ParsedArg | null {
  if (!text) return null
  const colonIdx = text.indexOf(':')
  if (colonIdx === -1) return null
  const name = text.slice(0, colonIdx).trim()
  let rest = text.slice(colonIdx + 1).trim()
  let defaultValue: string | undefined
  const eqIdx = rest.indexOf('=')
  if (eqIdx !== -1) {
    defaultValue = rest.slice(eqIdx + 1).trim()
    rest = rest.slice(0, eqIdx).trim()
  }
  return { name, type: rest, defaultValue }
}

function stripComments(sdl: string): string {
  return sdl.replace(/#.*$/gm, '').replace(/"""[\s\S]*?"""/g, '').replace(/'''[\s\S]*?'''/g, '')
}

export function parseSchemaSDL(sdl: string): ParsedSchema {
  const types = new Map<string, ParsedType>()
  const cleaned = stripComments(sdl)

  const typeBlockRegex = /^\s*(type|input|interface|enum|union|scalar)\s+(\w+)(\s+implements\s+[^{]*)?\s*{/gm
  let match
  while ((match = typeBlockRegex.exec(cleaned)) !== null) {
    const kind = match[1]
    const name = match[2]
    const startIdx = match.index + match[0].length
    let depth = 1
    let endIdx = startIdx
    for (let i = startIdx; i < cleaned.length; i++) {
      if (cleaned[i] === '{') depth++
      else if (cleaned[i] === '}') {
        depth--
        if (depth === 0) { endIdx = i; break }
      }
    }
    const body = cleaned.slice(startIdx, endIdx)
    const directives = parseDirectives(match[0])

    if (kind === 'enum') {
      const values = body
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l && !l.startsWith('#') && !l.startsWith('@'))
      types.set(name, { name, kind: 'ENUM', fields: [], values, memberTypes: [], directives })
    } else if (kind === 'union') {
      const memberTypes = body
        .split('|')
        .map((l) => l.trim())
        .filter((l) => l && l !== '=')
      types.set(name, { name, kind: 'UNION', fields: [], values: [], memberTypes, directives })
    } else {
      const kindMap: Record<string, ParsedType['kind']> = {
        type: 'OBJECT',
        input: 'INPUT_OBJECT',
        interface: 'INTERFACE',
      }
      const fields = parseFields(body)
      types.set(name, {
        name,
        kind: kindMap[kind] || 'OBJECT',
        fields,
        values: [],
        memberTypes: [],
        directives,
      })
    }
  }

  const scalarRegex = /^\s*scalar\s+(\w+)/gm
  while ((match = scalarRegex.exec(cleaned)) !== null) {
    const name = match[1]
    if (!types.has(name)) {
      types.set(name, { name, kind: 'SCALAR', fields: [], values: [], memberTypes: [], directives: [] })
    }
  }

  const unionInlineRegex = /^\s*union\s+(\w+)\s*=\s*([^{\n]+)/gm
  while ((match = unionInlineRegex.exec(cleaned)) !== null) {
    const name = match[1]
    if (!types.has(name)) {
      const memberTypes = match[2].split('|').map((l) => l.trim()).filter(Boolean)
      types.set(name, { name, kind: 'UNION', fields: [], values: [], memberTypes, directives: [] })
    }
  }

  return { types }
}

function parseFields(body: string): ParsedField[] {
  const fields: ParsedField[] = []
  const lines = body.split('\n')
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('@')) continue
    const fieldMatch = trimmed.match(/^(\w+)\s*(\([^)]*\))?\s*:\s*(.+)$/)
    if (fieldMatch) {
      const name = fieldMatch[1]
      const argsStr = fieldMatch[2] ? fieldMatch[2].slice(1, -1) : ''
      const typeAndDirectives = fieldMatch[3].trim()
      const directives: string[] = []
      let typePart = typeAndDirectives
      const atIdx = typeAndDirectives.indexOf('@')
      if (atIdx !== -1) {
        typePart = typeAndDirectives.slice(0, atIdx).trim()
        directives.push(...parseDirectives(typeAndDirectives.slice(atIdx)))
      }
      const args = parseArgs(argsStr)
      fields.push({ name, type: typePart, args, directives })
    }
  }
  return fields
}

export interface TypeDiff {
  typeName: string
  changeType: 'added' | 'removed' | 'modified' | 'unchanged'
  sourceKind?: string
  targetKind?: string
  fieldDiffs: FieldDiff[]
  valueDiffs: ValueDiff[]
  memberTypeDiffs: MemberTypeDiff[]
  directiveDiffs: DirectiveDiff[]
}

export interface FieldDiff {
  fieldName: string
  changeType: 'added' | 'removed' | 'modified' | 'unchanged'
  sourceType?: string
  targetType?: string
  argDiffs: ArgDiff[]
  directiveDiffs: DirectiveDiff[]
}

export interface ArgDiff {
  argName: string
  changeType: 'added' | 'removed' | 'modified' | 'unchanged'
  sourceType?: string
  targetType?: string
  sourceDefault?: string
  targetDefault?: string
}

export interface ValueDiff {
  value: string
  changeType: 'added' | 'removed'
}

export interface MemberTypeDiff {
  memberType: string
  changeType: 'added' | 'removed'
}

export interface DirectiveDiff {
  directive: string
  changeType: 'added' | 'removed'
}

export interface SchemaDiffResult {
  sourceEnvironment: string
  targetEnvironment: string
  typeDiffs: TypeDiff[]
  summary: {
    typesAdded: number
    typesRemoved: number
    typesModified: number
    typesUnchanged: number
    fieldsAdded: number
    fieldsRemoved: number
    fieldsModified: number
  }
}

export function computeSchemaDiff(
  sourceSDLs: { subgraphName: string; sdl: string }[],
  targetSDLs: { subgraphName: string; sdl: string }[]
): SchemaDiffResult {
  const sourceSchema = mergeParsedSchemas(sourceSDLs.map((s) => ({ name: s.subgraphName, parsed: parseSchemaSDL(s.sdl) })))
  const targetSchema = mergeParsedSchemas(targetSDLs.map((s) => ({ name: s.subgraphName, parsed: parseSchemaSDL(s.sdl) })))

  const allTypeNames = new Set([...sourceSchema.types.keys(), ...targetSchema.types.keys()])
  const typeDiffs: TypeDiff[] = []
  const summary = { typesAdded: 0, typesRemoved: 0, typesModified: 0, typesUnchanged: 0, fieldsAdded: 0, fieldsRemoved: 0, fieldsModified: 0 }

  for (const typeName of allTypeNames) {
    const sourceType = sourceSchema.types.get(typeName)
    const targetType = targetSchema.types.get(typeName)

    if (sourceType && !targetType) {
      typeDiffs.push({
        typeName, changeType: 'removed', sourceKind: sourceType.kind,
        fieldDiffs: sourceType.fields.map((f) => ({ fieldName: f.name, changeType: 'removed' as const, sourceType: f.type, argDiffs: [], directiveDiffs: [] })),
        valueDiffs: sourceType.values.map((v) => ({ value: v, changeType: 'removed' as const })),
        memberTypeDiffs: sourceType.memberTypes.map((m) => ({ memberType: m, changeType: 'removed' as const })),
        directiveDiffs: sourceType.directives.map((d) => ({ directive: d, changeType: 'removed' as const })),
      })
      summary.typesRemoved++
      summary.fieldsRemoved += sourceType.fields.length
    } else if (!sourceType && targetType) {
      typeDiffs.push({
        typeName, changeType: 'added', targetKind: targetType.kind,
        fieldDiffs: targetType.fields.map((f) => ({ fieldName: f.name, changeType: 'added' as const, targetType: f.type, argDiffs: [], directiveDiffs: [] })),
        valueDiffs: targetType.values.map((v) => ({ value: v, changeType: 'added' as const })),
        memberTypeDiffs: targetType.memberTypes.map((m) => ({ memberType: m, changeType: 'added' as const })),
        directiveDiffs: targetType.directives.map((d) => ({ directive: d, changeType: 'added' as const })),
      })
      summary.typesAdded++
      summary.fieldsAdded += targetType.fields.length
    } else if (sourceType && targetType) {
      const { diff, fieldStats } = diffTypes(sourceType, targetType)
      typeDiffs.push(diff)
      if (diff.changeType === 'unchanged') {
        summary.typesUnchanged++
      } else {
        summary.typesModified++
        summary.fieldsAdded += fieldStats.added
        summary.fieldsRemoved += fieldStats.removed
        summary.fieldsModified += fieldStats.modified
      }
    }
  }

  const sorted = typeDiffs.sort((a, b) => {
    const order = { removed: 0, added: 1, modified: 2, unchanged: 3 }
    return order[a.changeType] - order[b.changeType] || a.typeName.localeCompare(b.typeName)
  })

  return { sourceEnvironment: '', targetEnvironment: '', typeDiffs: sorted, summary }
}

function diffTypes(source: ParsedType, target: ParsedType): { diff: TypeDiff; fieldStats: { added: number; removed: number; modified: number } } {
  const fieldStats = { added: 0, removed: 0, modified: 0 }
  const allFieldNames = new Set([...source.fields.map((f) => f.name), ...target.fields.map((f) => f.name)])
  const fieldDiffs: FieldDiff[] = []

  for (const fieldName of allFieldNames) {
    const sourceField = source.fields.find((f) => f.name === fieldName)
    const targetField = target.fields.find((f) => f.name === fieldName)

    if (sourceField && !targetField) {
      fieldDiffs.push({ fieldName, changeType: 'removed', sourceType: sourceField.type, argDiffs: [], directiveDiffs: [] })
      fieldStats.removed++
    } else if (!sourceField && targetField) {
      fieldDiffs.push({ fieldName, changeType: 'added', targetType: targetField.type, argDiffs: [], directiveDiffs: [] })
      fieldStats.added++
    } else if (sourceField && targetField) {
      const isModified = sourceField.type !== targetField.type
      const argDiffs = diffArgs(sourceField.args, targetField.args)
      const dirDiffs = diffDirectives(sourceField.directives, targetField.directives)
      const hasArgChanges = argDiffs.some((a) => a.changeType !== 'unchanged')
      const hasDirChanges = dirDiffs.length > 0
      const changeType = isModified || hasArgChanges || hasDirChanges ? 'modified' : 'unchanged'
      if (changeType === 'modified') fieldStats.modified++
      fieldDiffs.push({
        fieldName,
        changeType,
        sourceType: sourceField.type,
        targetType: targetField.type,
        argDiffs,
        directiveDiffs: dirDiffs,
      })
    }
  }

  const allValues = new Set([...source.values, ...target.values])
  const valueDiffs: ValueDiff[] = []
  for (const v of allValues) {
    const inSource = source.values.includes(v)
    const inTarget = target.values.includes(v)
    if (inSource && !inTarget) valueDiffs.push({ value: v, changeType: 'removed' })
    else if (!inSource && inTarget) valueDiffs.push({ value: v, changeType: 'added' })
  }

  const allMembers = new Set([...source.memberTypes, ...target.memberTypes])
  const memberTypeDiffs: MemberTypeDiff[] = []
  for (const m of allMembers) {
    const inSource = source.memberTypes.includes(m)
    const inTarget = target.memberTypes.includes(m)
    if (inSource && !inTarget) memberTypeDiffs.push({ memberType: m, changeType: 'removed' })
    else if (!inSource && inTarget) memberTypeDiffs.push({ memberType: m, changeType: 'added' })
  }

  const dirDiffs = diffDirectives(source.directives, target.directives)
  const hasChanges = fieldDiffs.some((f) => f.changeType !== 'unchanged') || valueDiffs.length > 0 || memberTypeDiffs.length > 0 || dirDiffs.length > 0 || source.kind !== target.kind

  return {
    diff: {
      typeName: source.name,
      changeType: hasChanges ? 'modified' : 'unchanged',
      sourceKind: source.kind,
      targetKind: target.kind,
      fieldDiffs: fieldDiffs.sort((a, b) => {
        const order = { removed: 0, added: 1, modified: 2, unchanged: 3 }
        return order[a.changeType] - order[b.changeType] || a.fieldName.localeCompare(b.fieldName)
      }),
      valueDiffs,
      memberTypeDiffs,
      directiveDiffs: dirDiffs,
    },
    fieldStats,
  }
}

function diffArgs(source: ParsedArg[], target: ParsedArg[]): ArgDiff[] {
  const allNames = new Set([...source.map((a) => a.name), ...target.map((a) => a.name)])
  const diffs: ArgDiff[] = []
  for (const name of allNames) {
    const s = source.find((a) => a.name === name)
    const t = target.find((a) => a.name === name)
    if (s && !t) diffs.push({ argName: name, changeType: 'removed', sourceType: s.type, sourceDefault: s.defaultValue })
    else if (!s && t) diffs.push({ argName: name, changeType: 'added', targetType: t.type, targetDefault: t.defaultValue })
    else if (s && t) {
      const isModified = s.type !== t.type || s.defaultValue !== t.defaultValue
      diffs.push({ argName: name, changeType: isModified ? 'modified' : 'unchanged', sourceType: s.type, targetType: t.type, sourceDefault: s.defaultValue, targetDefault: t.defaultValue })
    }
  }
  return diffs
}

function diffDirectives(source: string[], target: string[]): DirectiveDiff[] {
  const diffs: DirectiveDiff[] = []
  for (const d of source) {
    if (!target.includes(d)) diffs.push({ directive: d, changeType: 'removed' })
  }
  for (const d of target) {
    if (!source.includes(d)) diffs.push({ directive: d, changeType: 'added' })
  }
  return diffs
}

function mergeParsedSchemas(schemas: { name: string; parsed: ParsedSchema }[]): ParsedSchema {
  const merged = new Map<string, ParsedType>()
  for (const { name: schemaName, parsed } of schemas) {
    for (const [typeName, type] of parsed.types) {
      const existing = merged.get(typeName)
      if (!existing) {
        merged.set(typeName, type)
      } else if (existing.kind === 'OBJECT' || existing.kind === 'INPUT_OBJECT' || existing.kind === 'INTERFACE') {
        const existingFieldNames = new Set(existing.fields.map((f) => f.name))
        for (const field of type.fields) {
          if (!existingFieldNames.has(field.name)) {
            existing.fields.push(field)
          }
        }
      } else if (existing.kind === 'ENUM') {
        const existingValues = new Set(existing.values)
        for (const v of type.values) {
          if (!existingValues.has(v)) existing.values.push(v)
        }
      } else if (existing.kind === 'UNION') {
        const existingMembers = new Set(existing.memberTypes)
        for (const m of type.memberTypes) {
          if (!existingMembers.has(m)) existing.memberTypes.push(m)
        }
      }
    }
  }
  return { types: merged }
}
