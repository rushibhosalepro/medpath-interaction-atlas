MATCH (d:Drug)
WHERE toLower(d.name) CONTAINS toLower($query)
   OR any(syn IN d.synonyms WHERE toLower(syn) CONTAINS toLower($query))
RETURN d.id AS id, d.name AS name, d.synonyms AS synonyms,
       d.kind AS kind, d.atcCode AS atcCode, d.atcName AS atcName
ORDER BY CASE WHEN toLower(d.name) STARTS WITH toLower($query) THEN 0 ELSE 1 END,
         d.name
LIMIT 8