package pe.josue.panico;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.telephony.TelephonyManager;
import android.text.InputType;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

public class MainActivity extends Activity {
    private static final String DIRECTORIO = "https://www.gob.pe/547";
    private static final String POLICIA_DEFECTO = "105";

    private SharedPreferences prefs;
    private HoldButton policia, serenazgo;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        prefs = getSharedPreferences("numeros", MODE_PRIVATE);

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(dp(16), dp(16), dp(16), dp(8));

        policia = new HoldButton(this, 0xFF0B6B3A, 0xFF17A05A, new Runnable() {
            @Override public void run() { call(police()); }
        });
        serenazgo = new HoldButton(this, 0xFF1557B0, 0xFF3D8BF2, new Runnable() {
            @Override public void run() {
                if (sereno().isEmpty()) settings(); else call(sereno());
            }
        });
        root.addView(policia, big(0));
        root.addView(serenazgo, big(dp(16)));

        Button cfg = new Button(this, null, android.R.attr.borderlessButtonStyle);
        cfg.setText("Configurar números");
        cfg.setAllCaps(false);
        cfg.setTextSize(17);
        cfg.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { settings(); }
        });
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2);
        lp.topMargin = dp(8);
        root.addView(cfg, lp);
        setContentView(root);
        refresh();

        // El permiso se pide al abrir por primera vez, nunca en plena emergencia.
        if (b == null && !canCall() && !prefs.getBoolean("pedido", false)) {
            prefs.edit().putBoolean("pedido", true).apply();
            requestPermissions(new String[]{Manifest.permission.CALL_PHONE}, 1);
        }
    }

    private String police() { return prefs.getString("policia", POLICIA_DEFECTO); }
    private String sereno() { return prefs.getString("serenazgo", ""); }

    private void refresh() {
        String hold = "Mantén presionado 1 segundo";
        policia.setContent("POLICÍA", police(), hold, false);
        boolean falta = sereno().isEmpty();
        serenazgo.setContent("SERENAZGO", falta ? "Sin número" : sereno(),
                falta ? "Toca para configurarlo" : hold, falta);
    }

    private boolean canCall() {
        return checkSelfPermission(Manifest.permission.CALL_PHONE) == PackageManager.PERMISSION_GRANTED;
    }

    /** Android no deja que una app llame sola a números que el teléfono clasifica como emergencia. */
    private boolean isEmergency(String n) {
        if (Build.VERSION.SDK_INT < 29) return false;
        try {
            Object tm = getSystemService(Context.TELEPHONY_SERVICE);
            Object r = TelephonyManager.class.getMethod("isEmergencyNumber", String.class).invoke(tm, n);
            return Boolean.TRUE.equals(r);
        } catch (Exception e) {
            return false;
        }
    }

    private void call(String n) {
        Uri uri = Uri.fromParts("tel", n, null);
        if (canCall() && !isEmergency(n)) {
            try {
                startActivity(new Intent(Intent.ACTION_CALL, uri));
                return;
            } catch (RuntimeException e) {
                // sigue con el marcador
            }
        }
        try {
            startActivity(new Intent(Intent.ACTION_DIAL, uri));
            toast("Toca el botón verde para llamar");
        } catch (RuntimeException e) {
            toast("No se pudo abrir el teléfono. Marca " + n);
        }
    }

    private void settings() {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(dp(24), dp(12), dp(24), 0);
        final EditText p = field(box, "Policía", police());
        final EditText s = field(box, "Serenazgo de tu distrito", sereno());

        Button dir = new Button(this, null, android.R.attr.borderlessButtonStyle);
        dir.setText("Buscar mi distrito en gob.pe");
        dir.setAllCaps(false);
        dir.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(DIRECTORIO)));
                } catch (RuntimeException e) {
                    toast("Abre " + DIRECTORIO);
                }
            }
        });
        box.addView(dir);
        ScrollView scroll = new ScrollView(this);
        scroll.addView(box);

        final AlertDialog d = new AlertDialog.Builder(this)
                .setTitle("Números")
                .setView(scroll)
                .setPositiveButton("Guardar", null)
                .setNegativeButton("Cancelar", null)
                .create();
        d.show();
        d.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                String np = Phone.clean(p.getText().toString());
                String ns = Phone.clean(s.getText().toString());
                if (np == null) { p.setError("Escribe un solo número, sin anexo"); return; }
                if (ns == null) { s.setError("Escribe un solo número, sin anexo"); return; }
                prefs.edit().putString("policia", np.isEmpty() ? POLICIA_DEFECTO : np)
                        .putString("serenazgo", ns).apply();
                refresh();
                d.dismiss();
            }
        });
    }

    private EditText field(LinearLayout box, String label, String value) {
        TextView t = new TextView(this);
        t.setText(label);
        EditText e = new EditText(this);
        e.setId(View.generateViewId());
        t.setLabelFor(e.getId());
        e.setInputType(InputType.TYPE_CLASS_PHONE);
        e.setSingleLine(true);
        e.setText(value);
        box.addView(t);
        box.addView(e);
        return e;
    }

    private LinearLayout.LayoutParams big(int top) {
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, 0, 1f);
        lp.topMargin = top;
        return lp;
    }

    private int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    private void toast(String s) { Toast.makeText(this, s, Toast.LENGTH_LONG).show(); }
}
