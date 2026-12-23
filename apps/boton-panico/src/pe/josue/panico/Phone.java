package pe.josue.panico;

/** Limpieza y validación de números. Sin dependencias de Android, para poder probarla. */
final class Phone {
    private Phone() {}

    /** Devuelve el número listo para marcar, "" si está vacío, o null si no es válido. */
    static String clean(String raw) {
        String s = raw.trim();
        if (s.isEmpty()) return "";
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < s.length(); i++) {
            char ch = s.charAt(i);
            if (ch >= '0' && ch <= '9') b.append(ch);
            else if (ch == '+' && b.length() == 0) b.append(ch);
            else if (" -().".indexOf(ch) < 0) return null;
        }
        int digits = b.length() - (b.length() > 0 && b.charAt(0) == '+' ? 1 : 0);
        return digits >= 3 && digits <= 12 ? b.toString() : null;
    }
}
