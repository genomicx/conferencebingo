import { Link, useLocation } from 'react-router-dom'
import { APP_VERSION } from '../lib/version'

export function About({ card = '/' }: { card?: string }) {
  const { state } = useLocation()
  return (
    <div className="about-page">
      <Link to={card} state={state}>Back to your card</Link>
      <h2>About Conference Bingo</h2>
      <section>
        <h3>How to play</h3>
        <ul>
          <li>Start with the card on screen or open Card settings to choose a conference, your own phrases or numbers.</li>
          <li>Mark a square when you hear the phrase or number. Select it again to undo. The centre is free.</li>
          <li>Five across, down or diagonally wins. Choose Large-text list for bigger type.</li>
        </ul>
      </section>
      <section>
        <h3>Playing together</h3>
        <p>Copy link gives everyone the same card without your marks. Anyone with a custom link can read your entire phrase list.</p>
        <p>Copy code works when everyone already has the same list in the same order. Choose New random card for another layout.</p>
        <p>Marks stay in this browser. If storage is blocked, they last only until you reload. Print your card or download a PNG or PDF to keep a copy.</p>
      </section>

      <section>
        <h3>Technology</h3>
        <p>Conference Bingo v{APP_VERSION} runs in your browser.</p>
        <ul>
          <li><strong>Canvas</strong> — card-to-image rendering for PNG export</li>
          <li><strong>jsPDF</strong> — PDF generation</li>
          <li><strong>React + Vite</strong> — frontend framework</li>
          <li><strong>Cloudflare Pages</strong> — global CDN hosting</li>
        </ul>
      </section>

      <section>
        <h3>Source code</h3>
        <p>
          Conference Bingo is open-source software. Contributions and issues welcome on{' '}
          <a href="https://github.com/genomicx/conferencebingo" target="_blank" rel="noopener noreferrer">
            GitHub
          </a>.
        </p>
      </section>

      <section>
        <h3>About the author</h3>
        <strong>Nabil-Fareed Alikhan</strong>
        <p className="about-role">
          Senior Bioinformatician, Centre for Genomic Pathogen Surveillance, University of Oxford
        </p>
        <p>
          Bioinformatics researcher and software developer specialising in microbial genomics.
          Builder of widely used open-source tools, peer-reviewed researcher, and co-host of
          the MicroBinfie podcast.
        </p>
        <div className="about-links">
          <a href="https://www.happykhan.com" target="_blank" rel="noopener noreferrer">happykhan.com</a>
          <a href="https://orcid.org/0000-0002-1243-0767" target="_blank" rel="noopener noreferrer">ORCID: 0000-0002-1243-0767</a>
          <a href="mailto:nabil@happykhan.com">nabil@happykhan.com</a>
          <a href="https://twitter.com/happy_khan" target="_blank" rel="noopener noreferrer">@happy_khan</a>
          <a href="https://mstdn.science/@happykhan" target="_blank" rel="noopener noreferrer">@happykhan@mstdn.science</a>
        </div>
      </section>

      <Link to={card} state={state}>Back to your card</Link>
    </div>
  )
}
