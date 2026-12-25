import Header from "@/components/Header";

export const metadata = { title: "Privacy" };

const sections: [string, string[]][] = [
  [
    "What we store",
    [
      "Your email address, name and picture, as Google or GitHub give them to us when you log in.",
      "The videos on your list, your place in them, your quiz answers, how long tasks took and the code that passed them.",
      "The problems you report, and which courses you built.",
    ],
  ],
  [
    "What stays in your browser",
    [
      "Your Anthropic API key. It passes through our server while a course is built, and we never save or log it. Logging out removes it.",
      "Code you typed but did not finish, and a video link you pasted before logging in.",
      "The cookies that keep you logged in. We use no advertising or analytics cookies.",
    ],
  ],
  [
    "Who else gets data",
    [
      "Supabase stores our database and handles logins.",
      "Anthropic gets the transcript and title of a video when its course is built. It does not get your name or email from us.",
      "YouTube plays the videos and serves their pictures, so it sees your visit and can set its own cookies.",
      "jsDelivr serves the Python engine when you open a Python task. Your code itself runs only in your browser.",
      "Everyone can see the courses in the library, but not who built them. You can hide yours on your profile.",
    ],
  ],
  [
    "How to delete it",
    [
      "Delete your account on your profile page. That removes everything above at once.",
      "The courses you built stay, without a link to you. If you started a free course, we keep a scrambled form (a hash) of your email address and the number of tries, only so that a new account does not get more.",
    ],
  ],
];

export default function PrivacyPage() {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-8">
        <h1 className="font-pixel text-5xl sm:text-[56px]">Privacy</h1>
        {sections.map(([title, points]) => (
          <section key={title} className="mt-10">
            <h2 className="text-2xl font-semibold">{title}</h2>
            <ul className="mt-3 flex list-disc flex-col gap-2 pl-5 text-muted">
              {points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </section>
        ))}
        <p className="mt-10 text-muted">
          Questions?{" "}
          <a href="https://github.com/Rokerpro/THB/issues" className="text-ink underline underline-offset-4">
            Ask on GitHub
          </a>
          . That page is public, so leave out personal details.
        </p>
      </main>
    </>
  );
}
