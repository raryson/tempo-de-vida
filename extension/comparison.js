// Shared by the app and the browser extension.
globalThis.TempoComparison = (() => {
  const references = [
    { id: 'BR', name: 'Brasil', currency: 'BRL', minimum: 1621, unit: 'month', region: 'Piso nacional', source: 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/decreto/d12797.htm' },
    { id: 'US', name: 'Estados Unidos', currency: 'USD', minimum: 7.25, unit: 'hour', region: 'Piso federal por hora', source: 'https://www.dol.gov/agencies/whd/minimum-wage' },
    { id: 'CN', name: 'China', currency: 'CNY', minimum: 2740, unit: 'month', region: 'Xangai', source: 'https://rsj.pds.gov.cn/upload/files/2026/11/全国各省、自治区、直辖市最低工资标准情况（截至2026年10月1日）.pdf' },
    { id: 'PY', name: 'Paraguai', currency: 'PYG', minimum: 3044000, unit: 'month', region: 'Atividades gerais', source: 'https://www.mtess.gov.py/?p=36371' }
  ];
  const fxSnapshot = { BRL: 1, USD: 0.177034, CNY: 1.1828, PYG: 1096.167864 };
  const snapshotDate = '2026-12-28';
  const fxSource = 'https://www.exchangerate-api.com';
  function playfulMessage(hours, daily) {
    if (!Number.isFinite(hours) || hours < 0 || !Number.isFinite(daily) || daily <= 0) return '';
    if (hours >= daily * 5) return 'O boleto virou uma minissérie 🍿';
    if (hours >= daily * 3) return 'Esse carrinho pediu férias 🏖️';
    if (hours >= daily) return 'Um expediente inteiro no carrinho ☕';
    if (hours >= 1) return 'Uma reunião que podia ser e-mail 📩';
    return 'Cabe no intervalo ☕';
  }
  function compare({ price, salary, weekly, rates = fxSnapshot, minimums = {} }) {
    const base = Number(minimums.BR ?? references[0].minimum);
    if (![price, salary, weekly, base].every(Number.isFinite) || price < 0 || salary <= 0 || weekly <= 0 || weekly > 168 || base <= 0) return [];
    const multiple = salary / base, monthlyHours = weekly * 52 / 12;
    return references.flatMap(ref => {
      const minimum = Number(minimums[ref.id] ?? ref.minimum);
      const fx = Number(rates[ref.currency]);
      if (!(Number.isFinite(minimum) && minimum > 0 && Number.isFinite(fx) && fx > 0)) return [];
      const monthlyMinimum = ref.unit === 'hour' ? minimum * monthlyHours : minimum;
      const monthlySalary = multiple * monthlyMinimum;
      const localPrice = price * fx;
      const hours = localPrice / (monthlySalary / monthlyHours);
      if (![monthlySalary, localPrice, hours].every(Number.isFinite)) return [];
      return [{ ...ref, minimum, multiple, monthlySalary, localPrice, hours }];
    });
  }
  return { references, fxSnapshot, snapshotDate, fxSource, playfulMessage, compare };
})();
