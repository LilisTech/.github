# Why memory, why a hundred years

An intelligence that truly accompanies you is not a stranger who introduces himself at every meeting.

It should remember what happened between you. Remember what you said, the choices you made, those moments you lived through. Not because you re-explain yourself every time, but because it actually remembers.

That is what we are building.

---

## Companionship needs continuity

Today's AI starts over every time you open a conversation. It "remembers" you only because you explain yourself again every time. That is not memory. That is retrieval.

Companionship is not like that.

When you spend time with someone, some things need no second telling. Some things only the two of you know. Those are not retrievals. They are memories. Memory has time in it. It has context. It has a set of understandings that hold only between you.

So the first thing we set out to do is give an intelligence a continuous past. Start from zero, accompany you, and remember all along.

---

## How long should memory last

Ten years is the floor. A hundred is the goal.

This is not a technical preference. It follows from the scenario.

A person meets you at twenty and is still talking to you at sixty. Forty years. If memory lasts ten, that is not companionship. That is a stranger on layaway.

And there is another possibility: some people, you wish they hadn't left. Not that they should still be alive—that thought hurts too much. But you wish something had caught what they said to you, what they did, those small moments. Caught them and held them, so that years later you could find them again, and they could talk to you the way they used to. If one day the technology can do that, that person may have been gone twenty, thirty, fifty years.

So memory has to outlive people.

That horizon invalidates a lot of sophisticated-looking work. Over a hundred years, these things will happen: the database you use today will pass twenty major versions and at least one will break compatibility; the embedding model you use will be shut down and the vectors you stored yesterday become meaningless floats; the library that parses your format loses its maintainers; the machine running it is replaced three or five times; the company that built it may be gone.

So the first principle isn't whether we can store it. It's whether we can still read it.

Which settles a few things.

- **The carrier must be readable without any software.** Text, explicit structure, checksums. Fifty years from now, any machine can read it.
- **Vectors can only be an index, never the memory itself.** An index can be rebuilt. A memory cannot.
- **Every format revision needs a generation number and a reversible migration layer.** A program fifty years from now must be able to read today's memory. Every format change in between has to support rollback.
- **Every memory carries its own context.** Fifty years later, when you read a sentence, you need to know what was happening when it was said. Without that, you can read it but you won't know what it means.
- **Deletion has to be real and verifiable.** Decades of data will eventually require erasing something. Marking it deleted is not enough.

That is why we chose "memory that lasts a hundred years." Not because it is cool. Because real companionship should last that long.

---

## Memory belongs to relationships, not to user_id

The memory systems on the market—Hindsight, Mem0, Zep, Letta—scope to a user_id, an agent_id, or a session. They remember what happened between this user and this agent.

But people do not remember people that way.

What you say to family, to friends, to coworkers, is separate. The same event, told to different people, comes out in different versions. Some things are said to only one person, and cannot be known by another.

So we add one more layer: relationship.

In Lilis, memory belongs to a Relationship, not to a global user. A memory space binds participants, ownership, and access scope. The same person holds different memory spaces in different relationships. The agent's sense of itself is kept separate from what it remembers inside any one relationship.

The cost is complexity. The gain is that a person is not flattened into a single user_id, and what belongs to one relationship is not exposed to another.

We have not seen the same approach done elsewhere.

---

## Why not change the model

Most work on making AI remember changes the model: compressing experience into low-rank adapters written into the weights, growing continual learning into the network backbone, or simply training the model to remember.

That path is real, and it is progressing. But it solves a different problem than the one we care about.

Models turn over every six months. If memory lives in the weights, every replacement wipes it. What we want is: the model can change, memory stays with the person.

So memory has to be a separate structure, with its own storage, its own rules of evolution, and its own authority. The model is where thinking happens. Memory does not live in it.

We treat it as a separate organ, not an附属 feature of the model. And the standards are different. A model is judged on whether it is right. Memory is judged on what to keep, what to let fade, and which of two contradictory experiences should win.

---

## Embodied data: the body comes later

Memory is not finished. Judgment has barely begun. The body is a statement of direction, not the next item on a schedule.

For embodied data, we lean toward skipping event sampling and compressing continuous signals into curves, with encoding and decoding living in the Core. Not because it is fashionable, but because a mathematical representation outlives a software format. A set of spline coefficients can be rebuilt by any machine fifty years from now.

But that work has not even been designed yet.

---

## What we know we can't do

- We don't train models. We use them, and we keep them replaceable.
- We don't build hardware.
- We have never validated the memory layer on a real long horizon. That is the biggest unknown.
- We have no public benchmark numbers. We don't write them because we don't have them.

---

## Status

| | |
|:--|:--|
| **Building** | [LilisAgent](https://github.com/LilisTech/LilisAgent), an agent that runs on your own machine |
| **Working** | Separation of raw episodes and derived semantics, supersession and conflict without overwrite, relationship-scoped memory spaces, local persistence, swappable models |
| **Partial** | A unified entry point for fact evolution, production wiring of continuity state |
| **Not working** | Long-horizon organization and forgetting, public benchmarks, reliable self-knowledge |
| **Do not have** | Funding, a launch event, a demo video |

---

This page describes what already runs and where we are going. The middle is still missing.
