"""Генерує файли Mermaid у docs/diagrams."""
import pathlib
D = pathlib.Path(__file__).resolve().parent.parent / 'docs/diagrams'


def flow(step):
    return f'''flowchart TD
  A([Початок]) --> B[/"f, x₀, x₁, y₀, n"/] --> C["h = (x₁ − x₀)/n, x = x₀, y = y₀, i = 0"]
  C --> D{{"i < n?"}}
  D -- ні --> E[/"масиви x, y"/] --> Z([Кінець])
  D -- так --> F["{step}"]
  F --> G{{"y скінченне?"}}
  G -- ні --> H[/"Переповнення біля x + h"/] --> Z
  G -- так --> I["x = x₀ + (i + 1)·h, зберегти (x, y), i = i + 1"] --> D
'''


FILES = {
    '01-euler': flow('k₁ = f(x, y)<br/>y = y + h·k₁'),
    '02-heun': flow('k₁ = f(x, y)<br/>k₂ = f(x + h, y + h·k₁)<br/>y = y + h/2·(k₁ + k₂)'),
    '03-rk4': flow('k₁ = f(x, y)<br/>k₂ = f(x + h/2, y + h/2·k₁)<br/>k₃ = f(x + h/2, y + h/2·k₂)<br/>k₄ = f(x + h, y + h·k₃)<br/>y = y + h/6·(k₁ + 2k₂ + 2k₃ + k₄)'),
    '04-class': '''classDiagram
  class StepStrategy {
    <<abstract>>
    +key
    +name
    +order
    +step(f, x, y, h)*
  }
  class EulerStrategy
  class HeunStrategy
  class RungeKutta4Strategy
  class OdeSolver {
    +StepStrategy strategy
    +setStrategy(strategy)
    +solve(problem, n, onStep)
  }
  class CauchyProblem {
    +f
    +number x0
    +number x1
    +number[] y0
    +exact
    +scalar(p)$ CauchyProblem
  }
  class Chart {
    +draw(spec)
  }
  class Player {
    +load(count)
    +seek(i)
    +play()
    +pause()
  }
  StepStrategy <|-- EulerStrategy
  StepStrategy <|-- HeunStrategy
  StepStrategy <|-- RungeKutta4Strategy
  OdeSolver o-- StepStrategy : стратегія
  OdeSolver ..> CauchyProblem
  Main ..> OdeSolver
  Main --> Chart
  Main --> Player
''',
    '05-sequence': '''sequenceDiagram
  actor U as Користувач
  participant M as main.js
  participant A as analysis.js
  participant O as OdeSolver
  participant T as StepStrategy
  participant C as Chart
  U->>M: обирає n і методи
  loop для кожного обраного методу
    M->>A: runMethod(problem, key, n)
    A->>O: solve(problem, n)
    loop n кроків
      O->>T: step(f, x, y, h)
      T-->>O: y, stages
    end
    alt значення скінченні
      O-->>A: xs, ys
      A-->>M: похибки, час
    else переповнення
      O-->>A: xs, ys, failed
      A-->>M: failed
    end
  end
  M->>C: draw(розв'язок), draw(похибка)
  C->>C: axisBounds: min і max
  C-->>U: графіки й таблиця
''',
}
for name, text in FILES.items():
    (D / (name + '.mmd')).write_text(text, encoding='utf-8', newline='\n')
