interface Actor {
  id: number
  cf: number[]
}

interface Frame {
  t: number
  players: Actor[]
  ball?: { cf: number[] } | null
}

// Interpolate position only. Keep orientation, flags and roster from the earlier frame.
export function networkVisualFrame(
  a: Frame | undefined, b: Frame | undefined, at: number
): Frame | undefined {
  if (!a || !b || b.t <= a.t || b.t - a.t > 0.034 || at <= a.t) return a

  const fraction = Math.min(1, (at - a.t) / (b.t - a.t))
  function mix(from: number[], to: number[]) {
    return from.map((value, i) => {
      const next = to[i]
      return i < 3 && next !== undefined && Number.isFinite(next)
        ? value + (next - value) * fraction
        : value
    })
  }

  const next = new Map(b.players.map(player => [player.id, player]))
  return {
    ...a,
    players: a.players.map(player => {
      const target = next.get(player.id)
      return target ? { ...player, cf: mix(player.cf, target.cf) } : player
    }),
    ball: a.ball && b.ball ? { ...a.ball, cf: mix(a.ball.cf, b.ball.cf) } : a.ball
  }
}
