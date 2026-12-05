MATCH (l:MedList {id: $listId})-[:TAKES]->(a:Drug)-[i:INHIBITS]->(e:Enzyme)
      <-[s:SUBSTRATE_OF]-(b:Drug)<-[:TAKES]-(l)
WHERE a.id <> b.id
WITH a, e, b, i, s, i.score * s.sensitivityScore AS score
RETURN 'R1' AS rule, a.id AS perpetratorId, a.name AS perpetrator,
       e.name AS enzyme, b.id AS victimId, b.name AS victim,
       i.strength AS strength, s.sensitivity AS sensitivity,
       s.effect AS effect, i.source AS inhibitorSource,
       i.sourceUrl AS inhibitorSourceUrl, s.source AS substrateSource,
       s.sourceUrl AS substrateSourceUrl, score,
       CASE WHEN score >= 6 THEN 'high'
            WHEN score >= 3 THEN 'moderate'
            ELSE 'low' END AS severity,
       [a.name, e.name, b.name] AS path
ORDER BY score DESC, perpetrator, victim