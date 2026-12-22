/** ISO country codes, as orders, tax rules and shipping zones store them (XK = Kosovo). */
export const COUNTRY_CODES = (
  "XK AL MK ME RS BA HR SI AT DE CH LI IT FR BE NL LU GB IE ES PT AD MC SM VA MT GR CY BG RO MD UA PL CZ SK HU " +
  "DK SE NO FI IS EE LV LT BY TR GE AM AZ IL PS LB JO SY IQ IR SA AE QA KW BH OM YE EG LY TN DZ MA RU KZ UZ TM KG TJ " +
  "AF PK IN BD LK NP BT MV CN HK MO TW JP KR KP MN VN LA KH TH MM MY SG ID PH BN TL AU NZ PG FJ SB VU WS TO KI TV NR " +
  "MH FM PW US CA MX GT BZ SV HN NI CR PA CU JM HT DO BS BB TT AG DM GD KN LC VC CO VE GY SR EC PE BO BR PY UY AR CL " +
  "ZA NA BW ZW ZM MZ MW TZ KE UG RW BI SO DJ ET ER SD SS TD NE ML MR SN GM GW GN SL LR CI BF GH TG BJ NG CM GQ GA CG " +
  "CD CF AO ST CV KM SC MU MG LS SZ"
).split(" ");

/** The country's name in the dashboard language; the stored text when it is not a known code. */
export function countryName(code: string, locale: string) {
  if (!/^[A-Z]{2}$/.test(code)) {
    return code;
  }

  try {
    return new Intl.DisplayNames([locale], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}
