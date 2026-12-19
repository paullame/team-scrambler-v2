import { ArrowDown, Link2, RotateCcw } from "lucide-react";
import type { IntroductionChainRun } from "../../scenarios/introduction-chain/types.ts";

export function IntroductionChainResults({ run }: { run: IntroductionChainRun }) {
  const { chain } = run.result;
  return (
    <div className="result-stack">
      <div className="result-intro">
        <Link2 className="size-5" aria-hidden="true" />
        <div>
          <h3>Introduction order</h3>
          <p>Each person introduces the next. The last person introduces the first.</p>
        </div>
      </div>
      <ol className="introduction-chain">
        {chain.map((person, index) => {
          const next = chain[(index + 1) % chain.length];
          const closesChain = index === chain.length - 1;
          return (
            <li key={person.id} className="introduction-step">
              <span className="introduction-step__number" aria-hidden="true">
                {index + 1}
              </span>
              <div className="introduction-step__copy">
                <strong>{person.displayName}</strong>
                <span>introduces {next.displayName}</span>
              </div>
              <span className="introduction-step__arrow" aria-hidden="true">
                {closesChain ? <RotateCcw className="size-5" /> : <ArrowDown className="size-5" />}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="chain-closure">
        <RotateCcw className="size-4" aria-hidden="true" /> Closed loop: {chain.at(-1)?.displayName} introduces {chain[0]?.displayName}.
      </p>
    </div>
  );
}
