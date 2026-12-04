-- -----------------------------------------------------------------------------
-- 0010: coordenadas reais dos 8 bairros (Mapa Cultural com Leaflet/OpenStreetMap)
--
-- `public.bairro.latitude`/`longitude` existem desde a 0001 mas ficaram null
-- no seed da 0003 ("nenhuma coordenada real disponivel ainda"). Preenche
-- aqui com o centroide aproximado de cada bairro, geocodificado via
-- Nominatim (OpenStreetMap) em 2026-12-04 -- mesma fonte de dados do mapa
-- (TileLayer OSM), pra manter os pinos coerentes com a base cartografica.
--
-- "Agua Branca" nao tem centroide proprio indexado no OSM (bairro sem
-- poligono mapeado); usado o ponto de uma via dentro da regiao ("Recanto da
-- Agua Branca" / "Residencial Portal da Agua Branca", ambos as margens da
-- Av. Francisco Luiz Rasera) como aproximacao -- suficiente para o proposito
-- do prototipo (posicionar o marcador na regiao certa da cidade), nao uma
-- geocodificacao oficial do bairro.
-- -----------------------------------------------------------------------------

update public.bairro set latitude = -22.7265208, longitude = -47.6499970 where nome = 'Centro';
update public.bairro set latitude = -22.7046658, longitude = -47.6595247 where nome = 'Vila Rezende';
update public.bairro set latitude = -22.7377645, longitude = -47.6572739 where nome = 'Paulista';
update public.bairro set latitude = -22.7421677, longitude = -47.6252805 where nome = 'Piracicamirim';
update public.bairro set latitude = -22.6784453, longitude = -47.6759893 where nome = 'Santa Terezinha';
update public.bairro set latitude = -22.7207636, longitude = -47.6687409 where nome = 'Nova Piracicaba';
update public.bairro set latitude = -22.7615000, longitude = -47.6369000 where nome = 'Água Branca';
update public.bairro set latitude = -22.6855338, longitude = -47.6356870 where nome = 'Santa Rosa';
