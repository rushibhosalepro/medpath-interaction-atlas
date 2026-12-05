MATCH (l:MedList {id: $listId})-[:TAKES]->(b:Drug)-[:SUBSTRATE_OF]->(e:Enzyme)
WITH l, b, collect(DISTINCT e) AS routes
WHERE size(routes) > 1 AND all(e IN routes WHERE EXISTS {
  MATCH (l)-[:TAKES]->(x:Drug)-[:INHIBITS]->(e)
  WHERE x.id <> b.id
})
UNWIND routes AS e
MATCH (b)-[s:SUBSTRATE_OF]->(e)
MATCH (l)-[:TAKES]->(x:Drug)-[i:INHIBITS]->(e)
WHERE x.id <> b.id
WITH b, routes, collect(DISTINCT {
  id: x.id,
  name: x.name,
  enzyme: e.name,
  strength: i.strength,
  sensitivity: s.sensitivity,
  source: i.source,
  sourceUrl: i.sourceUrl,
  substrateSource: s.source,
  substrateSourceUrl: s.sourceUrl
}) AS blockers, max(i.score * s.sensitivityScore) AS score
RETURN 'R4' AS rule, b.id AS victimId, b.name AS victim,
       [route IN routes | route.name] AS routes,
       blockers, score,
       CASE WHEN score >= 6 THEN 'high'
            WHEN score >= 3 THEN 'moderate'
            ELSE 'low' END AS severity,
       [b.name] AS path
ORDER BY score DESC, victim