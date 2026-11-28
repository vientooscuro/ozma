const tones: Record<string, string> = {
  холодный: 'neutral',
  прохладный: 'info',
  теплый: 'warning',
  тёплый: 'warning',
  горячий: 'clay',
}

export function warmupStatusTone(label: string, value: string): string | null {
  if (!/^статус прогрева(?:\s*\([^)]*\))?$/iu.test(label.trim())) return null
  return tones[value.trim().toLowerCase()] ?? null
}
