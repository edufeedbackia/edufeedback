"use client"

import { useMemo } from "react"

interface MathRendererProps {
  content: string
  className?: string
}

export default function MathRenderer({ content, className = "" }: MathRendererProps) {
  const processedContent = useMemo(() => {
    if (!content) return ""

    let processed = content

    // Procesar fórmulas en bloque: $$...$$ o \[...\]
    processed = processed.replace(/\$\$([^\$]+)\$\$/g, (_, formula) => {
      return `<div class="math-block">${escapeAndFormatFormula(formula.trim())}</div>`
    })

    processed = processed.replace(/\\\[([^\]]+)\\\]/g, (_, formula) => {
      return `<div class="math-block">${escapeAndFormatFormula(formula.trim())}</div>`
    })

    // Procesar fórmulas en línea: $...$ o \(...\)
    processed = processed.replace(/\$([^\$]+)\$/g, (_, formula) => {
      return `<span class="math-inline">${escapeAndFormatFormula(formula.trim())}</span>`
    })

    processed = processed.replace(/\\\(([^\)]+)\\\)/g, (_, formula) => {
      return `<span class="math-inline">${escapeAndFormatFormula(formula.trim())}</span>`
    })

    return processed
  }, [content])

  return (
    <div
      className={`math-content ${className}`}
      dangerouslySetInnerHTML={{ __html: processedContent }}
      style={{
        whiteSpace: "pre-wrap",
      }}
    />
  )
}

function escapeAndFormatFormula(formula: string): string {
  // Limpiar espacios extra
  let formatted = formula.trim()

  // Reemplazar comandos LaTeX comunes con símbolos Unicode o HTML
  const replacements: Record<string, string> = {
    // Operadores matemáticos
    "\\times": "×",
    "\\div": "÷",
    "\\pm": "±",
    "\\mp": "∓",
    "\\cdot": "·",
    "\\ast": "*",
    "\\star": "⋆",
    "\\circ": "∘",
    "\\bullet": "•",

    // Relaciones
    "\\leq": "≤",
    "\\geq": "≥",
    "\\neq": "≠",
    "\\equiv": "≡",
    "\\approx": "≈",
    "\\sim": "~",
    "\\simeq": "≃",
    "\\cong": "≅",
    "\\propto": "∝",

    // Flechas
    "\\rightarrow": "→",
    "\\leftarrow": "←",
    "\\leftrightarrow": "↔",
    "\\Rightarrow": "⇒",
    "\\Leftarrow": "⇐",
    "\\Leftrightarrow": "⇔",

    // Símbolos de conjunto
    "\\in": "∈",
    "\\notin": "∉",
    "\\subset": "⊂",
    "\\supset": "⊃",
    "\\subseteq": "⊆",
    "\\supseteq": "⊇",
    "\\cup": "∪",
    "\\cap": "∩",
    "\\emptyset": "∅",
    "\\varnothing": "∅",

    // Lógica
    "\\forall": "∀",
    "\\exists": "∃",
    "\\neg": "¬",
    "\\land": "∧",
    "\\lor": "∨",
    "\\implies": "⇒",
    "\\iff": "⇔",

    // Letras griegas minúsculas
    "\\alpha": "α",
    "\\beta": "β",
    "\\gamma": "γ",
    "\\delta": "δ",
    "\\epsilon": "ε",
    "\\varepsilon": "ε",
    "\\zeta": "ζ",
    "\\eta": "η",
    "\\theta": "θ",
    "\\vartheta": "ϑ",
    "\\iota": "ι",
    "\\kappa": "κ",
    "\\lambda": "λ",
    "\\mu": "μ",
    "\\nu": "ν",
    "\\xi": "ξ",
    "\\pi": "π",
    "\\varpi": "ϖ",
    "\\rho": "ρ",
    "\\varrho": "ϱ",
    "\\sigma": "σ",
    "\\varsigma": "ς",
    "\\tau": "τ",
    "\\upsilon": "υ",
    "\\phi": "φ",
    "\\varphi": "ϕ",
    "\\chi": "χ",
    "\\psi": "ψ",
    "\\omega": "ω",

    // Letras griegas mayúsculas
    "\\Gamma": "Γ",
    "\\Delta": "Δ",
    "\\Theta": "Θ",
    "\\Lambda": "Λ",
    "\\Xi": "Ξ",
    "\\Pi": "Π",
    "\\Sigma": "Σ",
    "\\Upsilon": "Υ",
    "\\Phi": "Φ",
    "\\Psi": "Ψ",
    "\\Omega": "Ω",

    // Otros símbolos
    "\\infty": "∞",
    "\\partial": "∂",
    "\\nabla": "∇",
    "\\angle": "∠",
    "\\triangle": "△",
    "\\degree": "°",
    "\\prime": "′",
    "\\int": "∫",
    "\\sum": "∑",
    "\\prod": "∏",

    // Espacios
    "\\quad": "  ",
    "\\qquad": "    ",
    "\\ ": " ",
  }

  // Aplicar reemplazos
  for (const [latex, symbol] of Object.entries(replacements)) {
    formatted = formatted.replace(new RegExp(latex.replace(/\\/g, "\\\\"), "g"), symbol)
  }

  // Procesar fracciones: \frac{a}{b}
  formatted = formatted.replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, (_, num, den) => {
    return `<span class="fraction"><span class="numerator">${num}</span><span class="denominator">${den}</span></span>`
  })

  // Procesar exponentes: ^{...} o ^x
  formatted = formatted.replace(/\^(\{[^}]+\}|[a-zA-Z0-9])/g, (_, exp) => {
    const content = exp.startsWith("{") ? exp.slice(1, -1) : exp
    return `<sup>${content}</sup>`
  })

  // Procesar subíndices: _{...} o _x
  formatted = formatted.replace(/_(\{[^}]+\}|[a-zA-Z0-9])/g, (_, sub) => {
    const content = sub.startsWith("{") ? sub.slice(1, -1) : sub
    return `<sub>${content}</sub>`
  })

  // Procesar raíces cuadradas: \sqrt{...} o \sqrt[n]{...}
  formatted = formatted.replace(/\\sqrt\[([^\]]+)\]\{([^}]+)\}/g, (_, n, content) => {
    return `<span class="root"><sup class="root-index">${n}</sup>√<span class="root-content">${content}</span></span>`
  })

  formatted = formatted.replace(/\\sqrt\{([^}]+)\}/g, (_, content) => {
    return `√<span class="root-content">${content}</span>`
  })

  return formatted
}
