// Every code sample is run against the API by test/guides.test.js, which compares the printed output.
export const GUIDES = [
  {
    id: 'section-194c-in-income-tax-act-2025',
    shortTitle: 'Section 194C in the Income-tax Act 2025',
    title: 'What replaced section 194C in the Income-tax Act 2025?',
    summary: 'Contractor TDS moved from section 194C to section 393(1), Table Sl. No. 6(i). See the rate, both limits and how to read them from JSON.',
    date: '2026-12-26',
    modified: '2026-12-26',
    sections: [
      {
        heading: 'The short answer',
        body: 'Section 393(1), Table Sl. No. 6(i). The Income Tax Department\'s TDS Compliance FAQ names this pair and warns that quoting 194C can cause errors when a TDS return is filed. In this API the row id is 393-1-6-i.',
      },
      {
        heading: 'Rate and limits',
        body: 'The rate is 1% when the contractor is an individual or a Hindu undivided family and 2% for anyone else. Tax is due when a single sum is above Rs 30,000, or when the sums in the tax year add up to more than Rs 1,00,000. Your code has to test both limits.',
        code: {
          text: `const res = await fetch('{origin}/v1/tds/393-1-6-i');
const { data } = await res.json();
for (const r of data.rates) console.log(r.percent + '%', '-', r.applies_to);
for (const t of data.thresholds) console.log(t.amount_inr, '-', t.applies_to);`,
          output: `1% - contractor is an individual or HUF
2% - any other contractor
30000 - a single sum
100000 - total of such sums in the tax year`,
        },
      },
      {
        heading: 'Who escapes it',
        body: 'Two cases are linked to the row under no_deduction_cases: a goods transporter with ten or fewer vehicles who gives a declaration with PAN (the payer must also report the payment), and work an individual or HUF gets done purely for personal purposes. The Finance Act 2026 also added supply of manpower under the client\'s supervision to the meaning of "work".',
      },
      {
        heading: 'Other old section numbers',
        body: '194C is the only old number mapped here, because it is the only pair found on an official page. For 194J, 194-I and the rest, search by the kind of payment.',
      },
    ],
    sample: '/v1/tds/393-1-6-i',
  },
  {
    id: 'tds-on-rent-income-tax-act-2025',
    shortTitle: 'TDS on rent in the Income-tax Act 2025',
    title: 'What is the TDS rate on rent under the Income-tax Act 2025?',
    summary: 'Rent has two rows: 2% from a tenant who is not a specified person, and 2% or 10% from a business. Both start above Rs 50,000 a month.',
    date: '2026-12-26',
    modified: '2026-12-26',
    sections: [
      {
        heading: 'Which row applies depends on who pays',
        body: 'A company, firm or other body is always a "specified person". An individual or HUF is one only if last year\'s turnover passed Rs 1 crore in business or Rs 50 lakh in a profession. Everyone else, such as a salaried tenant, falls in row 2(i).',
      },
      {
        heading: 'Compare the two rows',
        body: 'A specified person deducts 2% on machinery, plant or equipment and 10% on land, buildings, furniture or fittings. Any other payer deducts 2%.',
        code: {
          text: `const res = await fetch('{origin}/v1/tds?section=393(1)');
const { data } = await res.json();
for (const row of data.filter((r) => r.group === 'Rent')) {
  console.log(row.serial, row.payer);
  for (const r of row.rates) console.log('  ' + r.percent + '%', r.applies_to);
}`,
          output: `2(i) Person other than specified person.
  2% all payees
2(ii) Specified person.
  2% use of machinery, plant or equipment
  10% use of land, building, furniture or fittings`,
        },
      },
      {
        heading: 'The limit is monthly',
        body: 'Both rows use Rs 50,000 for a month or part of a month, not a yearly total. Under row 2(i) the tax is deducted once, for the last month of the tax year or of the tenancy.',
      },
      {
        heading: 'If the landlord is a non-resident',
        body: 'These rows cover residents only. Rent to a non-resident falls in section 393(2), Sl. No. 17, where the Act says "rates in force" and gives no rupee limit.',
      },
    ],
    sample: '/v1/search?q=rent',
  },
  {
    id: 'tcs-rates-from-1-april-2026',
    shortTitle: 'TCS rates from 1 April 2026',
    title: 'What are the TCS rates from 1 April 2026?',
    summary: 'The Finance Act 2026 moved most TCS rows to 2%, including overseas tours and education remittances. Compare each new rate with the first printed one.',
    date: '2026-12-26',
    modified: '2026-12-26',
    sections: [
      {
        heading: 'What changed',
        body: 'Liquor, scrap, and coal, lignite and iron ore went up from 1% to 2%. Tendu leaves came down from 5% to 2%. Remittances for education or medical treatment came down from 5% to 2%. Overseas tour packages have a single 2% in place of the 5% and 20% slabs.',
      },
      {
        heading: 'List only the rows that changed',
        body: 'Each TCS row carries the rate now in the Act and the rate first printed in August 2025. Both Acts start on 1 April 2026, so the first printed rates were never applied.',
        code: {
          text: `const res = await fetch('{origin}/v1/tcs');
const { data } = await res.json();
const show = (rates) => rates.map((r) => r.percent + '%').join(' and ');
for (const row of data.filter((r) => r.changed_by)) {
  console.log(row.title + ': ' + show(row.rates_as_first_enacted) + ' -> ' + show(row.rates));
}`,
          output: `Alcoholic liquor: 1% -> 2%
Tendu leaves: 5% -> 2%
Scrap: 1% -> 2%
Coal, lignite and iron ore: 1% -> 2%
Foreign remittance under the LRS: 5% and 20% -> 2% and 20%
Overseas tour package: 5% and 20% -> 2%`,
        },
      },
      {
        heading: 'What stayed the same',
        body: 'Timber and forest produce stay at 2%, motor vehicles above Rs 10 lakh at 1%, and parking lots, toll plazas, mines and quarries at 2%. Remittances for other purposes stay at 20%.',
      },
      {
        heading: 'When the buyer gives no PAN',
        body: 'The rate becomes the higher of twice the row rate and 5%, with a ceiling of 20%. A non-resident without a permanent establishment in India is spared this increase. The text of section 397(2)(b) is in meta.general_rules of the same reply.',
      },
    ],
    sample: '/v1/tcs',
  },
];
