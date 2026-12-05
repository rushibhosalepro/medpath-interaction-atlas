MATCH (l:MedList {id: $listId})-[:TAKES]->(x:Drug)-[i:INHIBITS]->(e:Enzyme)
      <-[s:SUBSTRATE_OF]-(b:Drug)<-[:TAKES]-(l)
WHERE x.id <> b.id
WITH b, e, s, collect(DISTINCT {
  id: x.id,
  name: x.name,
  strength: i.strength,
  source: i.source,
  sourceUrl: i.sourceUrl
}) AS blockers, max(i.score * s.sensitivityScore) AS score
WHERE size(blockers) >= 2
RETURN 'R3' AS rule, b.id AS victimId, b.name AS victim,
       e.name AS enzyme, s.sensitivity AS sensitivity,
       s.source AS substrateSource, s.sourceUrl AS substrateSourceUrl,
       blockers, score,
       CASE WHEN score >= 6 THEN 'high'
            WHEN score >= 3 THEN 'moderate'
            ELSE 'low' END AS severity,
       [e.name, b.name] AS path
ORDER BY score DESC, victim, enzyme