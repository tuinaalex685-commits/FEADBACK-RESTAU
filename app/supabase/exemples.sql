-- Trois restaurants FICTIFS pour présenter TablePulse (noms, adresses, numéros, prix, clients et avis inventés).
-- Pour tout enlever, sans toucher aux vrais restaurants :
--   delete from restaurants where exemple; delete from clients where exemple;
do $$ begin
  if exists (select 1 from public.restaurants where exemple) then
    raise exception 'Les exemples sont deja installes : rien n''a ete modifie.';
  end if;
end $$;

create temp table ex on commit drop as select $j$
{
"restaurants": [
 {"slug":"le-verger-de-koulouba","nom":"Le Verger de Koulouba","accroche":"Braises, canaris et dolo, sous les manguiers.","description":"Une cour ombragée à deux pas du rond-point de Koulouba. Grillades au charbon de bois le soir, plats mijotés en canari à midi, et le dolo de petit mil servi frais.","photo":"poulet-braise","quartier":"Koulouba","ville":"Ouagadougou","adresse":"Rue 12.45, Koulouba, Ouagadougou","lat":12.3768,"lng":-1.5196,"tel":"+22600000001","ouvre":"11:00","ferme":"23:00","repos":null,
  "menu":{"Grillades":["poulet-braise"],"Canari":["pintade-dolo","ragout-canari"],"Plats":["riz-sauce-arachide","riz-sauce-feuille","to-de-mais","gonre-viande"],"Entrées et douceurs":["gnon-haricot","galettes-de-mil","degue"],"Boissons":["dolo","bissap","zoom-koom"]},
  "cadeaux":[["Dolo offert","Une calebasse de dolo au prochain repas.",30],["Galettes offertes","Une assiette de galettes de mil pour la table.",50],["Poulet braisé offert","Un poulet bicyclette braisé, table réservée.",120]]},
 {"slug":"la-terrasse-de-gounghin","nom":"La Terrasse de Gounghin","accroche":"Cuisine de maison, servie en terrasse.","description":"Une terrasse en hauteur sur l’avenue de Gounghin. Riz gras, foufou et sauces du jour, comme à la maison, avec des jus pressés sur place.","photo":"kedjenou-poulet","quartier":"Gounghin","ville":"Ouagadougou","adresse":"Avenue 9.08, Gounghin, Ouagadougou","lat":12.3601,"lng":-1.5478,"tel":"+22600000002","ouvre":"10:30","ferme":"22:00","repos":0,
  "menu":{"Plats de la maison":["riz-gras-poulet","kedjenou-poulet","haricots-saucisse","rognons-carottes"],"Sauces du jour":["foufou-arachide","to-gombo"],"À partager":["alloco-oeuf"],"Jus pressés":["bissap-menthe","gingembre","tamarin"]},
  "cadeaux":[["Jus offert","Un jus pressé au choix.",30],["Plat offert","Un plat de la maison au choix.",80]]},
 {"slug":"la-braise-de-koko","nom":"La Braise de Koko","accroche":"Poissons entiers et brochettes, braisés devant vous.","description":"Un grill de quartier à Bobo-Dioulasso. On choisit son poisson, on le voit passer sur la braise, et on le partage avec de l’attiéké ou de l’alloco.","photo":"poisson-braise","quartier":"Koko","ville":"Bobo-Dioulasso","adresse":"Rue 3.17, Koko, Bobo-Dioulasso","lat":11.1786,"lng":-4.2897,"tel":"+22600000003","ouvre":"12:00","ferme":"23:30","repos":1,
  "menu":{"À la braise":["poisson-braise","brochettes-boeuf","brochettes-mixtes"],"Assiettes":["attieke-thon","poisson-alloco","yassa-crevettes"],"Accompagnements":["alloco","attieke"],"Boissons":["jus-maison","gnamakoudji"]},
  "cadeaux":[["Alloco offert","Une portion d’alloco pour la table.",40],["Brochettes offertes","Quatre brochettes au prochain repas.",70],["Poisson braisé offert","Un poisson entier, avec son attiéké.",150]]}
],
"plats": {
 "poulet-braise":["Poulet bicyclette braisé","Poulet de ferme mariné au gingembre et à l’ail, braisé au charbon de bois.",6500,"Lionoor20","CC BY-SA 4.0","Poulet_du_Burkina_faso.jpg"],
 "pintade-dolo":["Pintade au dolo","Pintade mijotée au dolo de petit mil, servie dans son canari.",7500,"Royaume Saraï","CC BY-SA 4.0","Pintades_au_dolo_de_petit_mil,_go%C3%BBt_du_Burkina.jpg"],
 "ragout-canari":["Ragoût de viande en canari","Ragoût mijoté longuement, piment frais à part.",4000,"Jacoma226","CC BY-SA 4.0","Assiette_d%27or.jpg"],
 "riz-sauce-arachide":["Riz, sauce arachide","Riz blanc et sauce à la pâte d’arachide, viande de bœuf fondante.",2500,"Jacoma226","CC BY-SA 4.0","Un_classique_savoureux.jpg"],
 "riz-sauce-feuille":["Riz, sauce feuille et poisson","Riz moulé, sauce aux feuilles et poisson frit.",3000,"Ibrahim Somgalia Guitti","CC BY-SA 4.0","Plat_de_riz_%C3%A0_la_sauce_%C3%A9pinard.jpg","riz-sauce-feuille-poisson"],
 "to-de-mais":["Tô de maïs","Le tô du quotidien, servi avec la sauce du jour.",2000,"Jacoma226","CC BY-SA 4.0","Le_to_du_peuple.jpg"],
 "gonre-viande":["Gonré sauté à la viande","Gonré de haricot sauté, viande hachée, carottes et oignons.",3500,"Yendifa","CC BY 4.0","GAONRE.jpg"],
 "gnon-haricot":["Gnon de haricot","Beignets de haricot épicés, croustillants dehors, moelleux dedans.",1500,"Vineke","CC0","Gnon_de_haricot.jpg"],
 "galettes-de-mil":["Galettes de mil (massa)","Galettes de petit mil dorées à la poêle, sucrées ou salées.",1000,"Marina Ingrid","CC BY-SA 4.0","Galettes_de_petit_mil.jpg"],
 "degue":["Dégué","Couscous de mil au lait caillé sucré.",1000],
 "dolo":["Dolo de petit mil","Bière de mil artisanale, servie fraîche à la calebasse.",500],
 "bissap":["Jus de bissap","Fleurs d’hibiscus infusées, menthe et sucre de canne.",750],
 "zoom-koom":["Zoom-koom","Boisson de mil au gingembre et au tamarin.",750],
 "riz-gras-poulet":["Riz gras au poulet","Riz cuit dans la sauce tomate, petits pois et cuisse de poulet dorée.",2500,"Ei'eke","CC BY-SA 4.0","A_Nigeria_Jollof_Rice_with_chicken.jpg"],
 "kedjenou-poulet":["Kédjénou de poulet","Poulet cuit à l’étouffée avec tomates et piment doux, servi avec du riz.",4500,"Liliane.logbo","CC BY-SA 4.0","Kedjenou_de_Poulet.jpg"],
 "haricots-saucisse":["Haricots au gras, saucisse fumée","Haricots mijotés, saucisse et viande fumées, riz blanc.",3000,"Marina Ingrid","CC BY-SA 4.0","Assiettes_de_haricots_au_gras_%C3%A0_la_saucisse_fum%C3%A9e.jpg"],
 "rognons-carottes":["Rognons sautés aux carottes","Rognons saisis à feu vif, carottes, poivrons et oignons.",3500,"Marina Ingrid","CC BY-SA 4.0","Assiette_de_rognons_saut%C3%A9_%C3%A0_la_carotte.jpg"],
 "foufou-arachide":["Foufou, sauce arachide au poulet","Foufou pilé du jour, sauce arachide et morceaux de poulet.",3000,"Edem228","CC BY-SA 4.0","Fufu_accompagn%C3%A9_d%27une_sauce_arachide_au_poulet.JPG"],
 "to-gombo":["Tô, sauce gombo","Tô de maïs, gombo frais et soumbala.",1500],
 "alloco-oeuf":["Alloco et œuf","Banane plantain frite, œuf dur et piment de la maison.",1500,"Zakouski","CC BY-SA 4.0","Alloco_oeuf.jpg"],
 "bissap-menthe":["Bissap à la menthe","Hibiscus et menthe fraîche.",500],
 "gingembre":["Jus de gingembre","Gingembre pressé, citron vert.",500],
 "tamarin":["Jus de tamarin","Tamarin trempé la veille, peu sucré.",500],
 "poisson-braise":["Poisson braisé entier","Poisson du jour braisé, oignons confits et riz aux légumes.",7000,"Kalamuh 045","CC BY-SA 4.0","Le_yassa_au_poisson_01.jpg"],
 "brochettes-boeuf":["Brochettes aux légumes","Trois brochettes marinées, poivrons et oignons grillés.",2000,"Akouete","CC BY-SA 4.0","Brochettes_2.jpg"],
 "brochettes-mixtes":["Assiette de brochettes mixtes","Poulet et viande marinée, six brochettes à partager.",3500,"Chroland","CC BY-SA 4.0","Brochettes_diverses_par_Makeda_(traiteur_Lom%C3%A9_TOGO).JPG"],
 "attieke-thon":["Attiéké au thon","Attiéké, thon frit, oignons et piment frais.",2000,"Modjou","CC BY-SA 4.0","Un_plat_de_garba_2.jpg"],
 "poisson-alloco":["Poisson frit et alloco","Poisson entier frit, banane plantain et sauce pimentée.",3500,"Zak Le Messager","CC BY-SA 4.0","Alloco_et_Poisson.jpg"],
 "yassa-crevettes":["Yassa de crevettes au maïs","Crevettes au citron et aux oignons, semoule de maïs. Pour deux.",9000,"Seydou221","CC BY-SA 4.0","Yassa_crevettes_et_Ma%C3%AFs.jpg"],
 "alloco":["Alloco","Banane plantain bien mûre, frite à la commande.",1000,"Serein","CC BY-SA 3.0","Alloco.JPG"],
 "attieke":["Attiéké nature","Semoule de manioc, oignons et filet d’huile.",1000],
 "jus-maison":["Jus de la maison","Bissap, bouye ou gingembre, en grand verre.",750,"Kalamuh 045","CC BY-SA 4.0","Jus_de_bouye,_gingembre_et_bissap_01.jpg"],
 "gnamakoudji":["Gnamakoudji","Gingembre bien relevé, servi glacé.",500]
},
"indisponibles":["degue","rognons-carottes"],
"avis": [
 ["le-verger-de-koulouba","Mariam O.",0.2,{"poulet-braise":5,"dolo":4},"On a mangé avec les doigts et plus personne n’a parlé pendant dix minutes.",null],
 ["le-verger-de-koulouba","Boukary S.",1.1,{"pintade-dolo":5},"Mon père est difficile avec la pintade. Il a fini le plat.","Merci beaucoup ! Dites-lui que sa table l’attend sous le manguier."],
 ["le-verger-de-koulouba","Client de la table 7",2.3,{"poulet-braise":3},"Bon goût, mais il faut le commander en arrivant : quarante minutes d’attente.","Vous avez raison pour l’attente. On lance maintenant la braise dès 18 h."],
 ["le-verger-de-koulouba","Awa K.",3.4,{"galettes-de-mil":5,"bissap":4},"Les galettes de mon enfance. J’en ai pris deux fois.",null],
 ["le-verger-de-koulouba","Issouf Z.",5.2,{"ragout-canari":5},"Le piment à part, bonne idée : les enfants ont pu manger.",null],
 ["le-verger-de-koulouba","Edwige N.",6.6,{"riz-sauce-arachide":4,"zoom-koom":5},"Sauce épaisse, bien arachide, pas trop grasse. Je prends ça tous les vendredis.",null],
 ["le-verger-de-koulouba","Hamidou T.",9.3,{"riz-sauce-feuille":2},"Le poisson était froid au milieu, dommage car la sauce feuille a du goût.","Merci de nous l’avoir dit. On a revu la cuisson avec la cuisine, revenez goûter."],
 ["le-verger-de-koulouba","Fatimata B.",12.4,{"gnon-haricot":5,"gonre-viande":4},"L’assiette de gnon est partie en deux minutes. On aurait dû en prendre deux.",null],
 ["la-terrasse-de-gounghin","Salimata D.",0.4,{"riz-gras-poulet":5},"Le riz a pris tout le goût de la sauce, et la cuisse était bien dorée. Ma pause de midi est réglée.","Merci Salimata, à demain alors !"],
 ["la-terrasse-de-gounghin","Ousmane C.",1.6,{"kedjenou-poulet":5,"gingembre":5},"On ouvre le plat et toute la table se tait. Le poulet se détache tout seul.",null],
 ["la-terrasse-de-gounghin","Awa K.",2.7,{"alloco-oeuf":4},"Alloco bien mûr, pas gras. Le piment réveille, demandez-le à part.",null],
 ["la-terrasse-de-gounghin","Client de la table 3",4.1,{"haricots-saucisse":3},"Copieux, mais un peu trop salé pour moi.","C’est noté. La saucisse sale déjà le plat, on a réduit le sel dans les haricots."],
 ["la-terrasse-de-gounghin","Rokia M.",5.5,{"foufou-arachide":5},"Un foufou sans grumeaux, enfin. J’ai redemandé de la sauce et on me l’a apportée avec le sourire.",null],
 ["la-terrasse-de-gounghin","Solange P.",7.2,{"to-gombo":4,"tamarin":5},"Le tô est léger, et le jus de tamarin n’est pas noyé dans le sucre.",null],
 ["la-terrasse-de-gounghin","Moussa T.",10.8,{"riz-gras-poulet":4},"Vue sur l’avenue, plat servi en dix minutes. Il manque juste un peu d’ombre à treize heures.","Deux grands parasols arrivent sur la terrasse. Merci pour l’idée."],
 ["la-terrasse-de-gounghin","Aïcha R.",13.3,{"kedjenou-poulet":2},"Bon goût, mais il ne restait que des ailes à vingt et une heures.",null],
 ["la-braise-de-koko","Seydou F.",0.3,{"poisson-braise":5,"alloco":5},"On choisit le poisson, on le voit sur la braise, on le mange. Rien de plus, et c’est parfait.",null],
 ["la-braise-de-koko","Aminata L.",1.3,{"yassa-crevettes":5},"Le plat pour deux nourrit trois personnes. Les crevettes sont bien citronnées.","Merci Aminata ! La prochaine fois, venez à quatre."],
 ["la-braise-de-koko","Boukary S.",2.9,{"brochettes-boeuf":4,"gnamakoudji":5},"De passage à Bobo, je cherchais des brochettes. J’y suis retourné le lendemain.",null],
 ["la-braise-de-koko","Client de la table 11",3.8,{"brochettes-mixtes":3},"Les brochettes de poulet étaient un peu sèches, les autres très bien.","Merci, vous avez raison. Le poulet sort maintenant de la braise plus tôt."],
 ["la-braise-de-koko","Hamidou T.",5.9,{"attieke-thon":5},"L’attiéké est bien aéré et le thon croustille. À ce prix-là, je reviens chaque semaine.",null],
 ["la-braise-de-koko","Edwige N.",8.1,{"poisson-alloco":4,"jus-maison":5},"Goûtez le jus de bouye, on ne le trouve pas partout.",null],
 ["la-braise-de-koko","Rokia M.",11.7,{"poisson-braise":4},"Chair ferme, peau bien grillée. Un samedi, prévoyez d’arriver tôt.",null],
 ["la-braise-de-koko","Issouf Z.",14.5,{"alloco":2,"brochettes-boeuf":4},"Les brochettes oui, l’alloco ce soir-là était trop huileux.","Désolés pour ça. L’huile est maintenant changée deux fois par service."]
],
"stories": [
 ["le-verger-de-koulouba","Mariam O.",0.3,"31412505",1100,1650,"Le selfie d’abord, la fourchette ensuite."],
 ["le-verger-de-koulouba","Boukary S.",1.2,"6210508",1100,734,"Assis par terre, comme à la maison."],
 ["le-verger-de-koulouba","Fatimata B.",4.2,"24589438",1100,819,"Bien chaud, et servi avec le sourire."],
 ["le-verger-de-koulouba","Hamidou T.",7.6,"8556342",1100,733,"La bande est au complet, on peut commander."],
 ["la-terrasse-de-gounghin","Salimata D.",0.6,"1706017",1100,736,"Pause de midi. On a oublié l’heure."],
 ["la-terrasse-de-gounghin","Rokia M.",2.2,"31412508",1100,1650,"À trois, on goûte à tout."],
 ["la-terrasse-de-gounghin","Moussa T.",5.1,"29801753",1100,734,"Une assiette à l’ombre, le téléphone attendra."],
 ["la-terrasse-de-gounghin","Aïcha R.",8.4,"4046762",1100,1648,"Notre table préférée, et notre photo ratée préférée."],
 ["la-terrasse-de-gounghin","Ousmane C.",9.7,"37394262",1100,1595,"Après la cérémonie, tout le monde à table."],
 ["la-braise-de-koko","Aminata L.",0.9,"28732879",1100,1650,"Première fois ici, pas la dernière."],
 ["la-braise-de-koko","Awa K.",2.6,"33523254",1100,733,"Deux amies, un seul plat commandé au départ."],
 ["la-braise-de-koko","Seydou F.",4.8,"36354413",1100,1606,"Celui-là, je l’ai emporté."],
 ["la-braise-de-koko","Solange P.",6.9,"17599352",1100,733,"Soirée entre copines, on a tout partagé."],
 ["la-braise-de-koko","Edwige N.",8.2,"27177285",1100,733,"On a pris la photo avant. Après, il ne restait rien."]
]}
$j$::jsonb as d;

-- Identifiant stable, tiré d'un nom : le même exemple a toujours la même adresse.
create function pg_temp.i(t text) returns uuid language sql immutable as $$ select md5('tp:' || t)::uuid $$;

insert into restaurants (id, slug, nom, accroche, description, photo, quartier, ville, adresse, lat, lng, telephone, whatsapp, horaires, valide_le, exemple)
select pg_temp.i(r->>'slug'), r->>'slug', r->>'nom', r->>'accroche', r->>'description', '/demo/plats/' || (r->>'photo') || '.jpg', r->>'quartier', r->>'ville', r->>'adresse',
  (r->>'lat')::float8, (r->>'lng')::float8, r->>'tel', r->>'tel',
  (select jsonb_agg(case when j = (r->>'repos')::int then jsonb_build_object('jour', j, 'ferme', true)
     else jsonb_build_object('jour', j, 'ouverture', r->>'ouvre', 'fermeture', r->>'ferme') end order by j) from generate_series(0, 6) j),
  now(), true
from ex, jsonb_array_elements(d->'restaurants') r;

insert into abonnements (restaurant_id, essai_debut, essai_fin, note) select id, now(), now() + interval '1 year', 'Exemple' from restaurants where exemple;

create temp table menu on commit drop as
select pg_temp.i(r->>'slug') rid, r->>'slug' rs, c.nom cat, p.slug, d->'plats'->p.slug f, row_number() over (partition by r->>'slug' order by array_position(o.noms, c.nom), p.rang) rang, array_position(o.noms, c.nom) cat_rang, d->'indisponibles' ? p.slug absent
from ex, jsonb_array_elements(d->'restaurants') r,
  -- jsonb ne garde pas l'ordre des clés : les rubriques sont rangées par ce tableau.
  lateral (select array['Grillades','À la braise','Plats de la maison','Canari','Plats','Assiettes','Sauces du jour','À partager','Accompagnements','Entrées et douceurs','Jus pressés','Boissons'] noms) o,
  jsonb_each(r->'menu') c(nom, liste), jsonb_array_elements_text(c.liste) with ordinality p(slug, rang);

insert into categories (id, restaurant_id, nom, ordre) select distinct pg_temp.i(rs || cat), rid, cat, cat_rang from menu;
insert into plats (id, restaurant_id, categorie_id, slug, nom, description, prix, photo, credit, disponible, cree_le)
select pg_temp.i(rs || '/' || slug), rid, pg_temp.i(rs || cat), slug, f->>0, f->>1, (f->>2)::int,
  case when jsonb_array_length(f) > 3 then '/demo/plats/' || coalesce(f->>6, slug) || '.jpg' end,
  case when jsonb_array_length(f) > 3 then jsonb_build_object('auteur', f->>3, 'licence', f->>4, 'source', 'https://commons.wikimedia.org/wiki/File:' || (f->>5)) end,
  not absent, now() - interval '90 days' + rang * interval '1 minute'
from menu;
insert into recompenses (id, restaurant_id, nom, description, points)
select pg_temp.i(r->>'slug' || (c->>0)), pg_temp.i(r->>'slug'), c->>0, c->>1, (c->>2)::int from ex, jsonb_array_elements(d->'restaurants') r, jsonb_array_elements(r->'cadeaux') c;

insert into clients (id, nom_public, exemple)
select distinct pg_temp.i(n), n, true from (select x->>1 n from ex, jsonb_array_elements(d->'avis') x union select x->>1 from ex, jsonb_array_elements(d->'stories') x) t where n not like 'Client de%';

-- Toutes les visites : celles des avis écrits, celles des Story, et 45 par restaurant avec une note seule.
create temp table visites on commit drop as
select 'a' || n cle, x->>0 rs, case when x->>1 like 'Client de%' then null else x->>1 end qui, x->>1 signe, now() - (x->>2)::numeric * interval '1 day' le, x->3 notes, x->>4 texte, x->>5 reponse, null::jsonb story
from ex, jsonb_array_elements(d->'avis') with ordinality t(x, n)
union all
select 's' || n, x->>0, x->>1, x->>1, now() - (x->>2)::numeric * interval '1 day', null, null, null, x from ex, jsonb_array_elements(d->'stories') with ordinality t(x, n)
union all
select 'n' || g, m.rs, null, null, now() - (16 + g * 1.5) * interval '1 day',
  -- Tirage régulier et reproductible : deux plats par visite, environ neuf notes sur dix à 4 ou 5.
  jsonb_object_agg(m.slug, case when h % 19 = 0 then 2 when h % 11 = 0 then 3 when h % 3 = 0 then 4 else 5 end), null, null, null
from generate_series(1, 45) g, lateral (
  select rs, slug, ('x' || substr(md5(g || rs || slug), 1, 6))::bit(24)::int h, row_number() over (partition by rs order by md5(slug || g || rs)) k from menu where not absent) m
where m.k <= 2 group by g, m.rs;

insert into experiences (id, restaurant_id, numero, table_no, couverts, servie_le, expire_le)
select pg_temp.i(rs || cle), pg_temp.i(rs), 1000 + row_number() over (partition by rs order by le), coalesce(substring(signe from 'table ([0-9]+)'), (1 + abs(hashtext(cle)) % 14)::text), 1 + abs(hashtext(rs || cle)) % 5, le - interval '1 hour', le + interval '4 hours' from visites;
insert into prive.compteurs (restaurant_id, dernier_ticket) select restaurant_id, max(numero) from experiences where restaurant_id in (select id from restaurants where exemple) group by 1;
insert into experience_plats (experience_id, plat_id, restaurant_id, quantite)
select pg_temp.i(rs || cle), pg_temp.i(rs || '/' || k), pg_temp.i(rs), 1 from visites, jsonb_object_keys(notes) k;
insert into relations (restaurant_id, client_id, premiere_visite_le) select pg_temp.i(rs), pg_temp.i(qui), min(le) from visites where qui is not null group by 1, 2;
insert into experience_clients (experience_id, client_id, restaurant_id) select pg_temp.i(rs || cle), pg_temp.i(qui), pg_temp.i(rs) from visites where qui is not null;
insert into points (restaurant_id, client_id, points, motif, experience_id, cree_le) select pg_temp.i(rs), pg_temp.i(qui), 10, 'visite', pg_temp.i(rs || cle), le from visites where qui is not null;

insert into avis (id, restaurant_id, experience_id, client_id, pseudo, note_service, note_accueil, note_globale, recommande, commentaire, nb_coeurs, cree_le)
select pg_temp.i('avis' || rs || cle), pg_temp.i(rs), pg_temp.i(rs || cle), pg_temp.i(qui), case when qui is null then signe end, m, greatest(m, 4), m, m >= 3, texte,
  case when texte is null then 0 else abs(hashtext(texte)) % 23 end, le
from visites, lateral (select round(avg(value::int))::int m from jsonb_each_text(notes)) z where notes is not null;
insert into avis_plats (avis_id, experience_id, plat_id, note)
select pg_temp.i('avis' || rs || cle), pg_temp.i(rs || cle), pg_temp.i(rs || '/' || n.key), n.value::int from visites, jsonb_each_text(notes) n;
insert into reponses (avis_id, restaurant_id, texte, cree_le) select pg_temp.i('avis' || rs || cle), pg_temp.i(rs), reponse, least(le + interval '3 hours', now()) from visites where reponse is not null;

insert into stories (id, restaurant_id, experience_id, client_id, legende, moderation, nb_coeurs, cree_le)
select pg_temp.i('story' || rs || cle), pg_temp.i(rs), pg_temp.i(rs || cle), pg_temp.i(qui), story->>6, 'publie', 3 + abs(hashtext(cle)) % 31, le from visites where story is not null;
insert into story_medias (story_id, position, src, largeur, hauteur)
select pg_temp.i('story' || rs || cle), 0, '/demo/gens/' || (story->>3) || '.jpg', (story->>4)::int, (story->>5)::int from visites where story is not null;
