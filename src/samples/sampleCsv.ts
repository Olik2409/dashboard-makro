export interface SampleFileDefinition {
  id: 'monthly' | 'yearly';
  label: string;
  fileName: string;
  csvContent: string;
}

// Intentionally unsorted order across two indicators, semicolon delimiter, Polish decimal comma, and explicit empty values
const MONTHLY_SAMPLE_CSV = [
  'data;wskaznik;wartosc;jednostka',
  '2022-01;Inflacja CPI (r/r);9,4;%',
  '2022-02;Inflacja CPI (r/r);8,5;%',
  '2022-03;Inflacja CPI (r/r);11,0;%',
  '2022-04;Inflacja CPI (r/r);12,4;%',
  '2022-05;Inflacja CPI (r/r);13,9;%',
  '2022-06;Inflacja CPI (r/r);15,5;%',
  '2022-07;Inflacja CPI (r/r);;%',
  '2022-08;Inflacja CPI (r/r);16,1;%',
  '2022-09;Inflacja CPI (r/r);17,2;%',
  '2022-10;Inflacja CPI (r/r);17,9;%',
  '2022-11;Inflacja CPI (r/r);17,5;%',
  '2022-12;Inflacja CPI (r/r);16,6;%',
  '2023-01;Inflacja CPI (r/r);16,6;%',
  '2023-02;Inflacja CPI (r/r);18,4;%',
  '2023-03;Inflacja CPI (r/r);16,1;%',
  '2023-04;Inflacja CPI (r/r);14,7;%',
  '2023-05;Inflacja CPI (r/r);13,0;%',
  '2023-06;Inflacja CPI (r/r);11,5;%',
  '2023-07;Inflacja CPI (r/r);10,8;%',
  '2023-08;Inflacja CPI (r/r);10,1;%',
  '2023-09;Inflacja CPI (r/r);8,2;%',
  '2023-10;Inflacja CPI (r/r);;%',
  '2023-11;Inflacja CPI (r/r);;%',
  '2023-12;Inflacja CPI (r/r);6,2;%',
  '2024-01;Inflacja CPI (r/r);3,7;%',
  '2024-02;Inflacja CPI (r/r);2,8;%',
  '2024-03;Inflacja CPI (r/r);2,0;%',
  '2024-04;Inflacja CPI (r/r);2,4;%',
  '2024-05;Inflacja CPI (r/r);2,5;%',
  '2024-06;Inflacja CPI (r/r);2,6;%',
  '2022-01;Stopa bezrobocia rejestrowanego;5,9;%',
  '2022-02;Stopa bezrobocia rejestrowanego;5,9;%',
  '2022-03;Stopa bezrobocia rejestrowanego;5,8;%',
  '2022-04;Stopa bezrobocia rejestrowanego;5,6;%',
  '2022-05;Stopa bezrobocia rejestrowanego;5,4;%',
  '2022-06;Stopa bezrobocia rejestrowanego;5,2;%',
  '2022-07;Stopa bezrobocia rejestrowanego;5,2;%',
  '2022-08;Stopa bezrobocia rejestrowanego;5,2;%',
  '2022-09;Stopa bezrobocia rejestrowanego;;%',
  '2022-10;Stopa bezrobocia rejestrowanego;5,1;%',
  '2022-11;Stopa bezrobocia rejestrowanego;5,1;%',
  '2022-12;Stopa bezrobocia rejestrowanego;5,2;%',
  '2023-01;Stopa bezrobocia rejestrowanego;5,5;%',
  '2023-02;Stopa bezrobocia rejestrowanego;5,5;%',
  '2023-03;Stopa bezrobocia rejestrowanego;5,4;%',
  '2023-04;Stopa bezrobocia rejestrowanego;5,2;%',
  '2023-05;Stopa bezrobocia rejestrowanego;5,1;%',
  '2023-06;Stopa bezrobocia rejestrowanego;5,0;%',
  '2023-07;Stopa bezrobocia rejestrowanego;5,0;%',
  '2023-08;Stopa bezrobocia rejestrowanego;5,0;%',
  '2023-09;Stopa bezrobocia rejestrowanego;5,0;%',
  '2023-10;Stopa bezrobocia rejestrowanego;5,0;%',
  '2023-11;Stopa bezrobocia rejestrowanego;;%',
  '2023-12;Stopa bezrobocia rejestrowanego;5,1;%',
  '2024-01;Stopa bezrobocia rejestrowanego;5,4;%',
  '2024-02;Stopa bezrobocia rejestrowanego;5,4;%',
  '2024-03;Stopa bezrobocia rejestrowanego;5,3;%',
  '2024-04;Stopa bezrobocia rejestrowanego;5,1;%',
  '2024-05;Stopa bezrobocia rejestrowanego;5,0;%',
  '2024-06;Stopa bezrobocia rejestrowanego;4,9;%',
].join('\n');

// Comma delimiter, dot decimals, yearly format (YYYY) with an isolated valid value and gap
const YEARLY_SAMPLE_CSV = [
  'data,wskaznik,wartosc,jednostka',
  '2015,Produkcja energii z OZE,22.7,TWh',
  '2016,Produkcja energii z OZE,22.8,TWh',
  '2017,Produkcja energii z OZE,24.1,TWh',
  '2018,Produkcja energii z OZE,,TWh',
  '2019,Produkcja energii z OZE,25.5,TWh',
  '2020,Produkcja energii z OZE,,TWh',
  '2021,Produkcja energii z OZE,30.6,TWh',
  '2022,Produkcja energii z OZE,37.7,TWh',
  '2023,Produkcja energii z OZE,45.2,TWh',
  '2024,Produkcja energii z OZE,50.1,TWh',
  '2015,Zużycie energii elektrycznej,161.4,TWh',
  '2016,Zużycie energii elektrycznej,164.6,TWh',
  '2017,Zużycie energii elektrycznej,168.1,TWh',
  '2018,Zużycie energii elektrycznej,170.9,TWh',
  '2019,Zużycie energii elektrycznej,169.4,TWh',
  '2020,Zużycie energii elektrycznej,165.5,TWh',
  '2021,Zużycie energii elektrycznej,174.4,TWh',
  '2022,Zużycie energii elektrycznej,,TWh',
  '2023,Zużycie energii elektrycznej,167.5,TWh',
  '2024,Zużycie energii elektrycznej,171.2,TWh',
].join('\n');

export const SAMPLE_FILES: readonly SampleFileDefinition[] = [
  {
    id: 'monthly',
    label: 'Dane miesięczne (RRRR-MM)',
    fileName: 'przyklad_miesieczny.csv',
    csvContent: MONTHLY_SAMPLE_CSV,
  },
  {
    id: 'yearly',
    label: 'Dane roczne (RRRR)',
    fileName: 'przyklad_roczny.csv',
    csvContent: YEARLY_SAMPLE_CSV,
  },
] as const;

export function triggerCsvDownload(fileName: string, csvContent: string): void {
  const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
