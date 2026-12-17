export default {
  title:'Template calculator', discipline:'General', code:'GEN-00',
  description:'Check the project header and preview an A4 calculation sheet.',
  render(container) {
    container.innerHTML = `
      <h2>01 &nbsp; Design inputs</h2>
      <div class="row"><b>Parameter</b><b>Value</b><b>Unit</b></div>
      <p>No design parameters defined.</p>
      <h2>02 &nbsp; Calculation procedure</h2>
      <div class="row"><b>Formula / reference</b><b>Substitution</b><b>Result</b></div>
      <p>Awaiting an approved calculation method.</p>
      <h2>03 &nbsp; Design checks</h2>
      <div class="row"><b>Safety factor</b><b>Criterion</b><b>Status</b></div>
      <div class="row"><span>—</span><span>—</span><strong>NOT EVALUATED</strong></div>
      <footer>BLANK TEMPLATE &nbsp; / &nbsp; NOT FOR DESIGN OR ISSUE</footer>`;
  }
};
