package study.yaslang.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle state) {
        registerPlugin(EtudeDocumentsPlugin.class);
        super.onCreate(state);
    }
}
