import Link from "next/link";
import type { ReactNode } from "react";
import CourseGrid from "@/components/CourseGrid";
import Header from "@/components/Header";
import LinkForm from "@/components/LinkForm";
import { Hint, Icon, type IconName, LockedRow, Logo, StepTabs, TestLine, Track } from "@/components/ui";
import { getCourses } from "@/lib/library";

const wrap = "mx-auto w-full max-w-7xl px-4 sm:px-8 xl:px-0";
const heading = "font-pixel text-4xl leading-[1.15] sm:text-[44px]";

// Code colors, as in the editor.
const K = ({ children }: { children: ReactNode }) => <span className="text-[#8db6ff]">{children}</span>;
const S = ({ children }: { children: ReactNode }) => <span className="text-[#e3b08a]">{children}</span>;
const N = ({ children }: { children: ReactNode }) => <span className="text-[#c7a6f0]">{children}</span>;

const code = [
  <><K>function</K>{" inStock(products) {"}</>,
  <>{"  "}<K>return</K>{" products.filter(p => p.stock);"}</>,
  "}",
  "",
  "inStock([",
  <>{"  { name: "}<S>{'"Mug"'}</S>{", stock: "}<N>4</N>{" },"}</>,
  <>{"  { name: "}<S>{'"Lamp"'}</S>{", stock: "}<N>0</N>{" },"}</>,
  <>{"  { name: "}<S>{'"Desk"'}</S>{", stock: "}<N>-1</N>{" },"}</>,
  "]);",
];

const checkpoints = [250, 692, 1085, 1780, 2300, 2875];

// A picture of a checkpoint. The buttons are drawn, not real, so it is hidden from screen readers.
function ProductView() {
  return (
    <div aria-hidden className="border border-line">
      <div className="px-6 py-4">
        <div className="flex justify-between gap-4">
          <span className="font-semibold">Chapter 3 checkpoint</span>
          <span className="text-muted">Paused at 18:05 of 47:55</span>
        </div>
        <Track
          className="mt-2"
          progress={1085 / 2875}
          marks={checkpoints.map((at, i) => ({ at: at / 2875, color: i < 3 ? "amber" : "line" }))}
        />
      </div>
      <div className="grid border-t border-line bg-panel lg:grid-cols-[400px_minmax(0,1fr)]">
        <div className="border-line lg:border-r">
          <StepTabs steps={["review", "quiz", "code"]} current="code" />
          <div className="p-6">
            <p className="font-pixel text-[26px] leading-tight">Keep only what is in stock</p>
            <p className="mt-2.5 text-muted">
              Write inStock so it returns a new array with only the products whose stock is above 0.
            </p>
            <div className="mt-10 flex items-end justify-between border-t border-line pt-4">
              <span className="font-mono text-4xl leading-none font-medium">2:24</span>
              <span className="text-sm text-muted">Next hint at 3:30</span>
            </div>
            <Track
              className="mt-5 [--track-bg:var(--color-panel)]"
              progress={0.48}
              marks={[
                { at: 0.4, color: "amber" },
                { at: 0.7, color: "muted" },
                { at: 1, color: "muted" },
              ]}
            />
            <div className="mt-5 flex flex-col gap-3">
              <Hint index={0}>
                filter keeps an item when your function returns something true. Which stock values count as true?
              </Hint>
              <LockedRow label="Hint 2, the approach" when="3:30" />
              <LockedRow label="Hint 3, almost there" when="5:00" />
              <LockedRow label="Solution" when="After hint 3" />
            </div>
            <span className="btn pointer-events-none mt-6">Give up and show solution</span>
          </div>
        </div>
        <div className="flex min-w-0 flex-col bg-well">
          <div className="flex h-12 items-center justify-between bg-panel pr-6">
            <span className="flex h-full items-center border-t-2 border-amber bg-well px-6 font-mono text-sm">
              inStock.js
            </span>
            <span className="text-sm text-muted">JavaScript</span>
          </div>
          <div className="flex-1 overflow-hidden py-4 font-mono text-[15px] leading-6 whitespace-pre">
            {code.map((line, i) => (
              <div key={i} className={`flex ${i === 1 ? "bg-raised" : ""}`}>
                <span className="w-15 shrink-0 pr-5 text-right text-muted">{i + 1}</span>
                <span>{line}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-line bg-panel px-6 py-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <span className="text-lg font-semibold">2 of 3 tests pass</span>
              <span className="text-sm text-muted">Runs only in your browser</span>
            </div>
            <ul className="mt-3 flex flex-col gap-2">
              <TestLine passed label="Keeps products with stock above 0" />
              <TestLine passed label="Drops products with 0 stock" />
              <TestLine passed={false} label="Drops products with negative stock" error="Desk has stock -1, but it was kept" />
            </ul>
            <div className="mt-5 flex gap-3">
              <span className="btn btn-primary pointer-events-none">
                <Icon name="play" />
                Run tests
              </span>
              <span className="btn pointer-events-none">Skip task</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StopStep({ icon, title, text, children }: { icon: IconName; title: string; text: string; children: ReactNode }) {
  return (
    <li className="flex flex-col border-line p-8 not-first:border-t lg:not-first:border-t-0 lg:not-first:border-l">
      <Icon name={icon} scale={1.5} className="h-6 text-amber" />
      <h3 className="mt-5 text-xl font-semibold">{title}</h3>
      <p className="mt-2 mb-10 text-muted">{text}</p>
      <div aria-hidden className="mt-auto min-h-36 border border-line bg-well p-4 text-[15px]">
        {children}
      </div>
    </li>
  );
}

const hints = [
  ["2:00", "The idea", "filter keeps an item when your function returns something true."],
  ["3:30", "The approach", "Compare stock to a number, so negatives come out false."],
  ["5:00", "Almost there", "You need > between p.stock and 0."],
];

export default async function Home() {
  const courses = await getCourses(3);
  return (
    <>
      <Header>
        <a href="#how" className="hidden hover:text-ink sm:block">
          How it works
        </a>
      </Header>

      <main>
        <section className={`${wrap} grid gap-8 py-12 lg:grid-cols-[1fr_560px] lg:pb-17`}>
          <h1 className="font-pixel text-5xl leading-[1.05] sm:text-7xl">
            The video stops.
            <br />
            You start.
          </h1>
          <div className="min-w-0">
            <p className="mb-8 text-lg text-muted lg:mb-12">
              Paste a YouTube coding tutorial. THB pauses it after each topic, and you answer questions and write code
              before it plays on.
            </p>
            <LinkForm />
            <p className="mt-3 text-muted">
              Or{" "}
              <Link href="/demo" className="text-ink underline underline-offset-4 hover:text-amber">
                try one checkpoint
              </Link>{" "}
              first. No account needed.
            </p>
          </div>
        </section>

        <div className={wrap}>
          <ProductView />
        </div>

        {courses.length > 0 && (
          <section className={`${wrap} pt-22`}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
              <h2 className={heading}>Or start with one of these</h2>
              <Link href="/library" className="text-muted underline underline-offset-4 hover:text-ink">
                Open the library
              </Link>
            </div>
            <CourseGrid courses={courses} />
          </section>
        )}

        <section id="how" className={`${wrap} pt-22`}>
          <h2 className={heading}>What happens at each stop</h2>
          <ol className="mt-8 grid border border-line bg-panel lg:grid-cols-3">
            <StopStep
              icon="back"
              title="First, what you missed"
              text="Two or three questions from earlier chapters. The ones you got wrong come back first."
            >
              <p className="font-semibold">Does map change the original array?</p>
              <p className="text-sm text-fail">You missed this in chapter 2</p>
              <div className="mt-6 grid grid-cols-2 gap-2 text-center text-base">
                <span className="border border-line bg-panel py-2">Yes</span>
                <span className="border border-line bg-panel py-2">No</span>
              </div>
            </StopStep>
            <StopStep
              icon="quiz"
              title="Next, what you just watched"
              text="Three to five questions on the chapter, each with an explanation as soon as you answer."
            >
              <p className="flex items-center gap-3 border-2 border-pass bg-panel px-3 py-2 text-base font-semibold">
                <Icon name="check" className="text-pass" />
                An empty array
              </p>
              <p className="mt-4 text-muted">Right. filter always gives you a new array, even with nothing in it.</p>
            </StopStep>
            <StopStep
              icon="code"
              title="Then, you write code"
              text="One small task in the editor. Pass the tests or skip it, and the video continues."
            >
              <pre className="font-mono text-sm leading-[1.6]">
                <K>function</K>
                {" inStock(products) {\n"}
                <span className="text-muted">{"  // your code here"}</span>
                {"\n}"}
              </pre>
              <p className="mt-5 flex items-center gap-2.5">
                <Icon name="cross" className="text-fail" />0 of 3 tests pass
              </p>
            </StopStep>
          </ol>
        </section>

        <section className={`${wrap} grid gap-10 py-20 lg:grid-cols-[520px_1fr] lg:gap-10 lg:py-24`}>
          <div>
            <h2 className={heading}>
              The timer gives hints.
              <br />
              It never fails you.
            </h2>
            <p className="mt-4 max-w-110 text-muted">
              Each task has an estimated time. Three hints unlock along the way, and the solution opens after the last
              one. You can take as long as you need.
            </p>
          </div>
          <div className="border border-line bg-panel p-6 sm:px-8">
            <div className="flex justify-between">
              <h3 className="font-semibold">A 5 minute task</h3>
              <span className="text-muted">5:00</span>
            </div>
            <Track
              className="my-4 [--track-bg:var(--color-panel)]"
              progress={1}
              marks={[0.4, 0.7, 1].map((at) => ({ at, color: "amber" }))}
            />
            <ul className="text-[15px]">
              {hints.map(([time, name, text]) => (
                <li key={time} className="grid grid-cols-[60px_1fr] gap-x-2 border-t border-line py-4 last:pb-0 sm:grid-cols-[60px_130px_1fr]">
                  <span className="font-mono text-amber">{time}</span>
                  <span className="font-semibold">{name}</span>
                  <span className="col-start-2 text-muted sm:col-start-auto">{text}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="border-t border-line">
          <div className={`${wrap} grid gap-8 py-10 lg:grid-cols-[1fr_560px]`}>
            <div>
              <h2 className="font-pixel text-4xl leading-[1.15]">Start with one tutorial</h2>
              <p className="mt-3 max-w-130 text-muted">
                Works with YouTube videos that have captions. Coding tasks are in JavaScript or Python.
              </p>
            </div>
            <LinkForm />
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className={`${wrap} flex min-h-20 items-center gap-8 text-sm text-muted sm:gap-14`}>
          <Logo height={16} />
          <a href="#how" className="ml-auto hover:text-ink">
            How it works
          </a>
          <Link href="/library" className="hover:text-ink">
            Library
          </Link>
          <Link href="/privacy" className="hover:text-ink">
            Privacy
          </Link>
        </div>
      </footer>
    </>
  );
}
