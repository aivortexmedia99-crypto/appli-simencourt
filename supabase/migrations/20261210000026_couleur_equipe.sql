-- Couleur d'accent propre à chaque équipe du club (rose par défaut).
alter table teams add column couleur text check (couleur ~ '^#[0-9A-Fa-f]{6}$');
