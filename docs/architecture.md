# Team Scrambler - Architecture Documentation (C4 Model)

This document describes the architecture of Team Scrambler using the **C4 Model**.

---

## C1: System Context Diagram

```mermaid
flowchart TB
    subgraph Users["Users"]
        U1["Team Organizer\n(Primary)"]
        U2["Team Member\n(Secondary)"]
    end

    subgraph System["Team Scrambler"]
        S[("Web Application\n(SPA)")]
    end

    subgraph External["External Systems"]
        B["Web Browser\nChrome/Firefox/Safari"]
        CSV[("CSV Files")]
        PNG[("PNG Export")]
    end

    U1 -->|uploads| CSV
    U1 -->|uses| B
    U2 -->|views results| B
    B -->|renders| S
    S -->|imports| CSV
    S -->|exports| PNG

    classDef usersStyle fill:#f9f,stroke:#333
    classDef systemStyle fill:#bbf,stroke:#333
    classDef externalStyle fill:#9f9,stroke:#333
    class Users usersStyle
    class System systemStyle
    class External externalStyle
```

**Stakeholders:**

- **Primary**: Team organizers who upload CSV files and configure team distribution
- **Secondary**: Team members who view the results

**Scope:** Single-page web application running entirely in the browser. No server-side processing.

---

## C2: Container Diagram

```mermaid
flowchart TB
    subgraph Containers["Containers"]
        direction TB
        
        subgraph SPA["Single-Page Application"]
            direction TB
            UI["React UI\nTypeScript + Tailwind"]
            Scenarios["Scenario Modules\nTyped validation + solvers"]
            Core["Shared Core Logic\nCSV + normalization + export"]
            State["React State\nInputs + immutable result run"]
        end
        
        Server["Cloudflare Workers\nStatic Assets + SPA Fallback"]
        
        Storage[("Browser Storage\nlocalStorage")]
    end

    subgraph External["External"]
        CSV[("CSV Files")]
        PNG[("PNG Images")]
        Browser["Web Browser"]
    end

    Browser -->|serves| Server
    Server -->|static files| SPA
    SPA -->|reads| CSV
    SPA -->|writes| PNG
    SPA -->|persists preferences| Storage
    
    UI -->|uses| State
    UI -->|calls| Scenarios
    Scenarios -->|uses| Core
    
    classDef containersStyle fill:#bbf,stroke:#333
    classDef externalStyle fill:#9f9,stroke:#333
    class Containers containersStyle
    class External externalStyle
```

| Container           | Technology                                  | Responsibility                                         | Persistence      |
| ------------------- | ------------------------------------------- | ------------------------------------------------------ | ---------------- |
| **SPA (Client)**    | React 19, TypeScript, Tailwind CSS, daisyui | User interface, CSV parsing, team scrambling algorithm | None (in-memory) |
| **Cloudflare Workers** | Workers Static Assets, `cf` CLI          | Serves static files with SPA fallback, security headers | None             |
| **Browser Storage** | localStorage                                | Theme preference                                       | Persistent       |

---

## C3: Component Diagram (SPA)

```mermaid
flowchart TB
    subgraph UI["UI Components"]
        direction TB
        App["App.tsx\nMain Container"]
        
        Sidebar["Sidebar\nCsvDropZone + ScramblerSettings"]
        Main["Main Area\nPeopleTable + TeamCards"]
        
        CsvDropZone["CsvDropZone\nCSV Import"]
        PeopleTable["PeopleTable\nIndividuals CRUD"]
        ScramblerSettings["ScramblerSettings\nConfiguration"]
        TeamCards["TeamCards\nResults Display"]
        QualityBanner["QualityBanner\nBalance Metrics"]
    end
    
    subgraph Core["Core Logic"]
        direction TB
        CsvParser["csvParser.ts\nCSV → Participants"]
        Shared["core/\nCSV + normalization + export"]
        ScenarioRegistry["scenarios/index.ts\nAvailable Scenarios"]
        TeamBalancing["team-balancing/\nAssignment + Balance Scoring"]
    end
    
    subgraph Types["Data Types"]
        T["types.ts\nParticipant + Criteria"]
        ST["scenarios/team-balancing/types.ts\nTeam + Settings + Result"]
    end

    App --> Sidebar
    App --> Main
    App --> QualityBanner
    
    Sidebar --> CsvDropZone
    Sidebar --> ScramblerSettings
    
    Main --> PeopleTable
    Main --> TeamCards
    
    CsvDropZone --> CsvParser
    PeopleTable --> T
    ScramblerSettings --> ST
    
    App --> ScenarioRegistry
    ScenarioRegistry --> TeamBalancing
    TeamBalancing --> T
    TeamBalancing --> ST
    TeamBalancing --> Shared
    
    TeamCards --> ST
    QualityBanner --> ST

    classDef uiStyle fill:#bbf,stroke:#333
    classDef coreStyle fill:#bfb,stroke:#333
    classDef typesStyle fill:#ffb,stroke:#333
    class UI uiStyle
    class Core coreStyle
    class Types typesStyle
```

### Component Responsibilities

| Component                   | File                               | Responsibility                                                       |
| --------------------------- | ---------------------------------- | -------------------------------------------------------------------- |
| **App**                     | `App.tsx`                          | Root presentation shell                                              |
| **useAppState**             | `hooks/useAppState.ts`             | Input state and immutable generated-result snapshots                 |
| **CsvDropZone**             | `components/CsvDropZone.tsx`       | Drag-and-drop CSV upload, parse errors                               |
| **PeopleTable**             | `components/PeopleTable.tsx`       | Display, edit, add, delete individuals                               |
| **ScramblerSettings**       | `components/ScramblerSettings.tsx` | Team size/count config, balance criteria selection                   |
| **TeamCards**               | `components/TeamCard.tsx`          | Visual team display, drag-and-drop reassign                          |
| **QualityBanner**           | `components/QualityBanner.tsx`     | Balance quality metrics and scoring                                  |
| **csvParser**               | `core/csvParser.ts`                | Parse CSV → participant objects, auto-detect columns                 |
| **shared core**             | `core/`                            | CSV parsing, value normalization, and safe CSV export                |
| **scenario registry**       | `scenarios/index.ts`               | Typed catalog of enabled grouping scenarios                          |
| **team-balancing scenario** | `scenarios/team-balancing/`        | Validate configuration, generate seeded teams, and calculate quality |
| **shared types**            | `types.ts`                         | Scenario-neutral participant and criterion types                     |

---

## C4: Code Diagram (Not Applicable)

The C4 model's Code level (class diagrams) is omitted for this project as the component structure is straightforward and the code is well-organized by feature.
The TypeScript type system provides sufficient structural documentation.

---

## Deployment View

```mermaid
flowchart TB
    subgraph Dev["Development"]
        L["Local Machine"]
        Vite["Vite Dev Server\n:5173"]
    end
    
    subgraph CI["CI/CD (GitHub Actions)"]
        Test["Test + Build"]
        Deploy["cf deploy"]
    end
    
    subgraph Prod["Production (Cloudflare)"]
        CF["Cloudflare Workers\nStatic Assets"]
        CDN["Cloudflare CDN\nGlobal Edge Network"]
        Domain["team-scrambler.paularoid.me\nCustom Domain"]
    end

    L -->|npm run dev| Vite
    Vite -->|Hot Reload| L
    
    Test -->|on push to main| Deploy
    Deploy -->|Workers Static Assets| CF
    CF -->|serves via| CDN
    CDN -->|HTTPS| Domain

    classDef devStyle fill:#9f9,stroke:#333
    classDef ciStyle fill:#ff9,stroke:#333
    classDef prodStyle fill:#bbf,stroke:#333
    class Dev devStyle
    class CI ciStyle
    class Prod prodStyle
```

### Deployment

| Environment            | Command           | Hosting                              |
| ---------------------- | ----------------- | ------------------------------------ |
| **Development**        | `npm run dev`     | Local Vite server on port 5173       |
| **Production Build**   | `npm run build`   | Generates Build Output v1 in `.cloudflare/output` |
| **Deploy**             | `npm run deploy`  | `cf deploy` to Cloudflare Workers    |
| **CI/CD**              | GitHub Actions    | Auto-deploys on push to `main`       |
| **Production URL**     | Custom domain     | `https://team-scrambler.paularoid.me` |

---

## Data Flow

```mermaid
flowchart LR
    CSV -->|upload| CsvDropZone
    CsvDropZone -->|parse| CsvParser
    CsvParser -->|"Participant[]"| PeopleTable
    PeopleTable -->|display| UI
    
    ScramblerSettings -->|config| TeamScenario[Team-balancing scenario]
    PeopleTable -->|"Participant[]"| TeamScenario
    TeamScenario -->|versioned result snapshot| TeamCards
    TeamScenario -->|metrics| Quality
    Quality -->|scores| QualityBanner
    
    TeamCards -->|export| PNG
    TeamCards -->|export| CSV
```

---

## Technology Stack

| Layer          | Technology            | Version  | Purpose                       |
| -------------- | --------------------- | -------- | ----------------------------- |
| **Runtime**    | Node.js               | 24.x     | JavaScript/TypeScript runtime |
| **Framework**  | React                 | 19.3.x   | UI component library          |
| **Language**   | TypeScript            | 7.x      | Type-safe JavaScript          |
| **Styling**    | Tailwind CSS          | 4.3.x    | Utility-first CSS             |
| **UI Library** | daisyUI               | 5.8.x    | Tailwind component library    |
| **Build Tool** | Vite                  | 8.4.x    | Frontend tooling              |
| **Testing**    | Vitest                | 5.1.x    | Unit + component testing      |
| **E2E Testing**| Playwright            | 1.66.x   | Browser workflow testing      |
| **Icons**      | Lucide React          | 1.94.x   | Icon library                  |
| **Export**     | html-to-image         | 1.11.x   | PNG export                    |
| **CSV Parsing**| papaparse             | 5.7.x    | CSV file parsing              |
| **Deployment** | Cloudflare Workers    | Static Assets | Edge hosting + CDN        |
| **CLI**        | `cf` (Cloudflare CLI) | 1.2.x    | Deployment and resource management |

---

## Architecture Characteristics

| Characteristic         | Description                                                 |
| ---------------------- | ----------------------------------------------------------- |
| **Architecture Style** | Single-Page Application (SPA)                               |
| **Deployment Model**   | Cloudflare Workers Static Assets (global edge CDN) |
| **State Management**   | React input state plus immutable generated-result snapshots |
| **Data Storage**       | In-memory (no server persistence)                           |
| **Routing**            | None; the current application has one screen                |
| **Offline Support**    | Browser cache only; no service worker guarantee             |
| **Responsiveness**     | Yes (mobile-first design)                                   |
| **Theming**            | Light/Dark mode via Tailwind                                |

---

## Related Documents

- [Algorithm Specification](ALGORITHM.md) - Technical details of the scrambling algorithm
- [ADRs](./adr/) - Architecture Decision Records
- [README](../README.md) - Project overview and usage
