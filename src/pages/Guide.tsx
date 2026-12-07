import { ArrowRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useDb } from '../data/store'
import { Badge, PageHeader } from '../ui/kit'

/** A guided walkthrough of the prototype, with links into live sample data. */
export default function Guide() {
  const db = useDb((d) => d)
  const pipeline = db.pipelines.find((p) => p.id === 'pl-ofsted') ?? db.pipelines[0]
  const versions = db.versions.filter((v) => v.pipelineId === pipeline?.id)
  const draft = versions.find((v) => v.state === 'draft')
  const active = versions.find((v) => v.id === pipeline?.activeVersionId)
  const work = draft ?? active
  const base = work ? `/pipelines/${pipeline.id}/versions/${work.id}` : '/pipelines'
  const stepLink = (code: string, hash = '') => {
    const s = work?.steps.find((x) => x.code === code)
    return s ? `${base}/steps/${s.id}${hash}` : `${base}/steps`
  }
  const newest = <T extends { submittedAt: string }>(list: T[]) => [...list].sort((a, b) => (a.submittedAt < b.submittedAt ? 1 : -1))[0]
  const missing = newest(db.requests.filter((r) => r.status === 'missing_input'))
  const retried = newest(db.requests.filter((r) => r.status === 'completed' && r.attemptCount > 1 && db.executions.some((e) => e.ownerId === r.id && e.status === 'reused')))
  const worked = newest(db.requests.filter((r) => r.orgId === 'org-harbour' && r.attemptCount > 1 && r.status === 'completed'))
  const review = db.reviews.find((r) => r.status === 'open' && db.requests.find((q) => q.id === r.requestId)?.pipelineId === pipeline?.id) ?? db.reviews.find((r) => r.status === 'open')
  const failedDelivery = db.deliveries.find((d) => d.status === 'failed')
  const queued = db.requests.filter((r) => r.status === 'queued').length

  return (
    <div className="mx-auto max-w-7xl p-6">
      <PageHeader
        title="Walkthrough"
        subtitle="Six short journeys that cover what the prototype does. Each step links to the right screen with the sample data already in place. Allow about 15 minutes for all six."
      />

      <div className="surface mb-5 p-5">
        <h2 className="text-base font-semibold">The idea in one minute</h2>
        <div className="mt-3 grid grid-cols-4 gap-4 text-sm">
          <Concept term="Pipeline">A workflow with a permanent key, such as “Ofsted theme summary”. Upstream systems submit work using the key.</Concept>
          <Concept term="Version">The exact configuration: inputs, steps, prompts and routing. A draft can be edited. A published version is frozen.</Concept>
          <Concept term="Request">One piece of work for one organisation. It keeps the version it was given when it was submitted.</Concept>
          <Concept term="Trace">The record of what happened: the evidence captured, each model call, why each route was taken, and the result.</Concept>
        </div>
        <p className="mt-4 text-xs text-neutral-500">
          Everything is sample data. Model calls, costs and Athena deliveries are simulated. Your changes are saved in this browser only, and <strong>Prototype settings → Reset demo data</strong> (bottom left) puts everything back, so explore freely.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-5">
        <Journey n={1} title="See how a pipeline is built" time="3 min" goal="A data scientist configures inputs, steps and routing without writing code.">
          <Step to="/pipelines">Open <b>Pipelines</b>. Each pipeline shows its key, its published version and any draft.</Step>
          <Step to={`${base}/inputs`}>Open the <b>Inputs</b> tab. Fixed inputs hold definitions. Dynamic inputs are looked up per organisation. Change the sample organisation on the right to <b>Riverside Studio School</b> to see a request that would stop for a missing input.</Step>
          <Step to={`${base}/steps`}>Open <b>Steps &amp; prompts</b>. The flow shows the entry step, each step and where its rules lead.</Step>
          <Step to={stepLink('generate_summary')}>Select <b>Generate summary</b>. The guided questions on the left become the prompt on the right. Edit an answer and watch the preview change.</Step>
          <Step to={stepLink('validate_claims', '#q-routing')}>Select <b>Validate claims against evidence</b> and look at <b>Routing</b>. A confident pass completes, a low-confidence pass goes to a second reviewer, and a material error goes to a person.</Step>
        </Journey>

        <Journey n={2} title="Test a draft and fix a problem" time="4 min" goal="Tests run live against the draft, and a failure leads straight back to the instruction that caused it.">
          <Step to={`${base}/tests`}>Open the <b>Test</b> tab and choose <b>Run test suite</b>. Five saved cases run at once and update live.</Step>
          <Step>One case fails: <b>No unsupported claims reach the validator</b>. Choose <b>Open trace</b>. The validator found a claim that no excerpt supports.</Step>
          <Step>Under <b>Fix it in the editor</b>, choose <b>Open evidence instructions (Q6)</b>, then <b>Use this example</b>. It adds a rule about awards and accreditations.</Step>
          <Step to={`${base}/tests`}>Go back to <b>Test</b> and run that case again. It now passes, and the comparison shows the prompt change and the new route.</Step>
          <Step to={stepLink('validate_claims', '#q-routing')}>Optional: in the validator’s first rule, change the confidence from <b>0.8</b> to <b>0.7</b>, then rerun <b>Low-confidence pass goes to second review</b>. The same model response now takes a different route.</Step>
        </Journey>

        <Journey n={3} title="Publish a version" time="2 min" goal="Publishing affects new requests only. Work already queued keeps its version.">
          <Step to="/requests?status=queued,retry_scheduled">Look at the queue first. {queued > 0 ? <>There {queued === 1 ? 'is' : 'are'} {queued} queued request{queued === 1 ? '' : 's'}; note the version.</> : 'Note the version on each waiting request.'}</Step>
          {draft ? (
            <Step to={`${base}/publish`}>Open <b>Review &amp; publish</b> on the draft. Check the comparison, enter an approver name and publish.</Step>
          ) : (
            <Step to={`/pipelines/${pipeline?.id}`}>There is no draft at the moment. Open the pipeline, choose <b>Create draft from this version</b>, change something, then use <b>Review &amp; publish</b>.</Step>
          )}
          <Step>Use <b>Submit request</b> (top right) to send a new request. It gets the new version and runs while you watch.</Step>
          <Step to="/requests?status=queued,retry_scheduled">The queued requests still show their original version. Choose <b>Run worker</b> to process them.</Step>
        </Journey>

        <Journey n={4} title="Investigate a request" time="2 min" goal="Any request answers four questions: what version ran, what evidence was used, why it took this route, and what the result was.">
          {worked && <Step to={`/requests/${worked.id}`}>Open <b>{worked.id}</b>. This is the brief’s worked example: the validator passed at 0.74, a second reviewer flagged the wording, and a retry fixed it.</Step>}
          <Step>Expand any step in the <b>Chronological trace</b> to see its inputs, the exact prompt, the raw response and why it was routed.</Step>
          {missing && <Step to={`/requests/${missing.id}`}>Open <b>{missing.id}</b>. A required input was missing, so it stopped with no model calls and no cost.</Step>}
          {retried && <Step to={`/requests/${retried.id}`}>Open <b>{retried.id}</b>. Attempt 2 restarted part-way through; the earlier steps are marked <b>Reused from attempt 1</b>.</Step>}
        </Journey>

        <Journey n={5} title="Review a flagged result" time="2 min" goal="A person can approve, edit, reject or rerun, and the original is always kept.">
          {review ? (
            <Step to={`/reviews/${review.id}`}>Open the review for <b>{review.requestId}</b>. Read the candidate, the validator’s finding and the source excerpts.</Step>
          ) : (
            <Step to="/reviews">Open <b>Manual review</b>. Nothing is waiting at the moment; reset the demo data to bring the sample cases back.</Step>
          )}
          <Step>Choose <b>Edit and approve</b>, remove the unsupported sentence and approve. The request completes and is delivered.</Step>
          <Step>Open the request from the link at the top. The original candidate is still there beside the approved edit.</Step>
          {failedDelivery && <Step to={`/requests/${failedDelivery.requestId}`}>Open <b>{failedDelivery.requestId}</b>, whose delivery to Athena failed. Choose <b>Retry delivery</b>. The AI attempt history does not change.</Step>}
        </Journey>

        <Journey n={6} title="Monitor the whole service" time="2 min" goal="The dashboard shows the health of the queue and links to the records behind each number.">
          <Step to="/">Open the <b>Dashboard</b>. Filter by pipeline, version or period, and select any tile or “View” link to see the requests behind it.</Step>
          <Step to="/models">Open <b>Models &amp; rates</b>. One model has no rate on purpose, so its calls are flagged as “unpriced” on the dashboard.</Step>
          <Step to="/activity">Open the <b>Audit log</b> for the full history of publishing, routing, reviews and deliveries.</Step>
          <Step>In <b>Prototype settings</b>, switch on <b>Simulate an Athena outage</b>, then submit a request. It completes, but its delivery fails and can be retried later.</Step>
        </Journey>
      </div>
    </div>
  )
}

function Concept({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div>
      <div className="font-semibold text-neutral-900">{term}</div>
      <p className="mt-0.5 text-xs leading-relaxed text-neutral-600">{children}</p>
    </div>
  )
}

function Journey({ n, title, time, goal, children }: { n: number; title: string; time: string; goal: string; children: ReactNode }) {
  return (
    <section className="surface p-5">
      <div className="flex items-center gap-2.5">
        <span className="flex size-7 items-center justify-center rounded-full bg-primary-600 text-sm font-semibold text-white">{n}</span>
        <h2 className="flex-1 text-base font-semibold">{title}</h2>
        <Badge>{time}</Badge>
      </div>
      <p className="mt-2 text-sm text-neutral-600">{goal}</p>
      <ol className="mt-3 space-y-2.5">{children}</ol>
    </section>
  )
}

function Step({ to, children }: { to?: string; children: ReactNode }) {
  return (
    <li className="flex items-start gap-3 border-t border-neutral-100 pt-2.5 text-sm text-neutral-700">
      <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-neutral-400" />
      <span className="flex-1 leading-relaxed [&_b]:font-semibold [&_b]:text-neutral-900">{children}</span>
      {to && (
        <Link to={to} className="inline-flex shrink-0 items-center gap-1 rounded-[6px] bg-primary-50 px-2 py-1 text-xs font-medium text-primary-700 hover:bg-primary-100">
          Go <ArrowRight className="size-3" />
        </Link>
      )}
    </li>
  )
}
