package study.yaslang.app;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import java.io.OutputStream;

// Saves a backup where the user picks, in chunks (see src/browser/android-documents.ts).
@CapacitorPlugin(name = "EtudeDocuments")
public class EtudeDocumentsPlugin extends Plugin {
    private OutputStream out;

    @PluginMethod
    public void choose(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType(call.getString("mime", "application/octet-stream"))
            .putExtra(Intent.EXTRA_TITLE, call.getString("name", "etude-backup.zip"));
        startActivityForResult(call, intent, "chosen");
    }

    @ActivityCallback
    private void chosen(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Intent data = result.getData();
        Uri uri = result.getResultCode() == Activity.RESULT_OK && data != null ? data.getData() : null;
        if (uri != null) {
            try {
                out = getContext().getContentResolver().openOutputStream(uri, "w");
                if (out == null) throw new IOException("could not open the file");
            } catch (IOException e) {
                call.reject(e.getMessage());
                return;
            }
        }
        call.resolve(new JSObject().put("cancelled", uri == null));
    }

    @PluginMethod
    public void write(PluginCall call) {
        try {
            out.write(Base64.decode(call.getString("data", ""), Base64.DEFAULT));
            call.resolve();
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    @PluginMethod
    public void finish(PluginCall call) {
        try {
            if (out != null) out.close();
            out = null;
            call.resolve();
        } catch (IOException e) {
            call.reject(e.getMessage());
        }
    }
}
