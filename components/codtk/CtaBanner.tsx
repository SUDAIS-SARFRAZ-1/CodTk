import { Btn } from "@/components/codtk/primitives";
import { DiveStage } from "@/components/codtk/DiveStage";
import { BOOKING_URL } from "@/lib/contact";

// Closing call to action above the footer: a black card with an example of a first enquiry and
// CodTK's reply beside it (static). The example makes
// no promise about reply times; those are stated once, in the hero.
export function CtaBanner({ dive = false }: { dive?: boolean }) {
  // On Home the card dives: it grows to fill the screen and the chat plays as you scroll.
  if (dive) {
    return (
      <DiveStage className="ctk-cta ctk-cdive" stageClassName="ctk-cdive__stage" section="start a project" labelledBy="cta-t">
        <Card />
      </DiveStage>
    );
  }
  return (
    <section className="ctk-cta" data-section="start a project" aria-labelledby="cta-t">
      <Card />
    </section>
  );
}

function Card() {
  return (
    <div className="ctk-cta__card" data-theme="dark">
      <span className="ctk-cta__low" aria-hidden="true" />
      <div className="ctk-cta__grid">
        <div className="ctk-cta__copy">
          <div className="ctk-cta__big">
            <h2
              id="cta-t"
            >
              <>Your next product starts here.</>
            </h2>
          </div>
          <p className="ctk-lead">
            Tell us the goal. We’ll come back with questions, a plan and a
            fixed quote.
          </p>
          <div className="ctk-actions">
            <Btn href="/contact">
              Get a fixed quote
            </Btn>
            <Btn href={BOOKING_URL} variant="secondary" external>
              Book a free 30-min call
            </Btn>
          </div>
        </div>

        <div className="ctk-chat" aria-hidden="true">
          <div className="ctk-chat__head">
            <span className="ctk-chat__avatar">CK</span>
            <span>
              <b>CodTK</b>
              <small>New project enquiry</small>
            </span>
          </div>
          <div className="ctk-chat__body">
            <p className="ctk-chat__msg ctk-chat__me">
              Hi CodTK, I have an idea for an online course platform. Students
              sign up, watch lessons and get a certificate. Can you help?
            </p>
            <span className="ctk-chat__msg ctk-chat__sent">Sent</span>
            <div className="ctk-chat__reply">
              <div className="ctk-chat__msg ctk-chat__them">
                Thanks, sounds great. A few quick questions so we can suggest
                an approach:
                <ol>
                  <li>Web only, or a mobile app too?</li>
                  <li>Will courses be free or paid?</li>
                  <li>Do you have designs yet?</li>
                </ol>
              </div>
            </div>
          </div>
          <div className="ctk-chat__foot">
            <span>Describe your project…</span>
            <i>
              <svg viewBox="0 0 24 24">
                <path d="M4 12l16-8-6 16-2-6z" />
              </svg>
            </i>
          </div>
        </div>
      </div>
    </div>
  );
}
