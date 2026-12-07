package io.github.wojciechtusz.eskawinterpatrol;

import android.content.Context;
import android.hardware.input.InputManager;
import android.os.Handler;
import android.os.Looper;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.webkit.WebView;

import org.json.JSONObject;

/**
 * Przekazuje pad do strony. WebView nie ma Gamepad API, więc aplikacja sama
 * czyta przyciski i gałki i wpisuje stan do window.nativePad
 * (js/pad.js): { connected, id, buttons: [17], axes: [4] } w standardowej
 * kolejności przycisków. Zdarzenia pada nie trafiają dalej do strony jako
 * klawisze, żeby gra nie dostała ich dwa razy.
 */
final class PadBridge implements InputManager.InputDeviceListener {
    static final int BUTTON_COUNT = 17;

    private final WebView webView;
    private final InputManager inputManager;
    private final boolean[] keyButtons = new boolean[BUTTON_COUNT];
    private final boolean[] axisButtons = new boolean[BUTTON_COUNT];
    private final float[] axes = new float[4];
    private int deviceId = -1;
    private String deviceName = "";
    private String lastSent = null;

    PadBridge(Context context, WebView webView) {
        this.webView = webView;
        this.inputManager = (InputManager) context.getSystemService(Context.INPUT_SERVICE);
        inputManager.registerInputDeviceListener(this, new Handler(Looper.getMainLooper()));
        findPad();
    }

    /** Standardowa kolejność przycisków (W3C „standard gamepad”). */
    static int buttonIndex(int keyCode) {
        switch (keyCode) {
            case KeyEvent.KEYCODE_BUTTON_A: return 0;
            case KeyEvent.KEYCODE_BUTTON_B: return 1;
            case KeyEvent.KEYCODE_BUTTON_X: return 2;
            case KeyEvent.KEYCODE_BUTTON_Y: return 3;
            case KeyEvent.KEYCODE_BUTTON_L1: return 4;
            case KeyEvent.KEYCODE_BUTTON_R1: return 5;
            case KeyEvent.KEYCODE_BUTTON_L2: return 6;
            case KeyEvent.KEYCODE_BUTTON_R2: return 7;
            case KeyEvent.KEYCODE_BUTTON_SELECT: return 8;
            case KeyEvent.KEYCODE_BUTTON_START: return 9;
            case KeyEvent.KEYCODE_BUTTON_THUMBL: return 10;
            case KeyEvent.KEYCODE_BUTTON_THUMBR: return 11;
            case KeyEvent.KEYCODE_DPAD_UP: return 12;
            case KeyEvent.KEYCODE_DPAD_DOWN: return 13;
            case KeyEvent.KEYCODE_DPAD_LEFT: return 14;
            case KeyEvent.KEYCODE_DPAD_RIGHT: return 15;
            case KeyEvent.KEYCODE_BUTTON_MODE: return 16;
            default: return -1;
        }
    }

    private static boolean hasSource(int sources, int source) {
        return (sources & source) == source;
    }

    /** Pad albo joystick (a nie klawiatura ze strzałkami). */
    static boolean isPadDevice(InputDevice device) {
        if (device == null) return false;
        int sources = device.getSources();
        return hasSource(sources, InputDevice.SOURCE_GAMEPAD) || hasSource(sources, InputDevice.SOURCE_JOYSTICK);
    }

    private static boolean isPadEvent(int source, InputDevice device) {
        if (hasSource(source, InputDevice.SOURCE_GAMEPAD) || hasSource(source, InputDevice.SOURCE_JOYSTICK)) return true;
        // Krzyżak pada przychodzi jako SOURCE_DPAD; strzałki zwykłej klawiatury zostają klawiszami.
        return hasSource(source, InputDevice.SOURCE_DPAD) && isPadDevice(device);
    }

    /** Zwraca true, gdy zdarzenie było z pada i zostało przekazane do strony. */
    boolean onKey(KeyEvent event) {
        if (!isPadEvent(event.getSource(), event.getDevice())) return false;
        int index = buttonIndex(event.getKeyCode());
        if (index < 0) return false;
        usePad(event.getDevice());
        if (event.getAction() == KeyEvent.ACTION_DOWN) {
            keyButtons[index] = true;
        } else if (event.getAction() == KeyEvent.ACTION_UP) {
            keyButtons[index] = false;
        }
        send();
        return true;
    }

    /** Gałki, krzyżak jako oś (HAT) i spusty jako osie. */
    boolean onMotion(MotionEvent event) {
        if (!hasSource(event.getSource(), InputDevice.SOURCE_JOYSTICK)) return false;
        if (event.getAction() != MotionEvent.ACTION_MOVE) return false;
        InputDevice device = event.getDevice();
        usePad(device);

        axes[0] = axis(event, device, MotionEvent.AXIS_X);
        axes[1] = axis(event, device, MotionEvent.AXIS_Y);
        axes[2] = axis(event, device, MotionEvent.AXIS_Z);
        axes[3] = axis(event, device, MotionEvent.AXIS_RZ);

        float hatX = event.getAxisValue(MotionEvent.AXIS_HAT_X);
        float hatY = event.getAxisValue(MotionEvent.AXIS_HAT_Y);
        axisButtons[12] = hatY < -0.5f;
        axisButtons[13] = hatY > 0.5f;
        axisButtons[14] = hatX < -0.5f;
        axisButtons[15] = hatX > 0.5f;
        axisButtons[6] = Math.max(event.getAxisValue(MotionEvent.AXIS_LTRIGGER), event.getAxisValue(MotionEvent.AXIS_BRAKE)) > 0.5f;
        axisButtons[7] = Math.max(event.getAxisValue(MotionEvent.AXIS_RTRIGGER), event.getAxisValue(MotionEvent.AXIS_GAS)) > 0.5f;

        send();
        return true;
    }

    /** Wartość osi; drgania wokół środka (strefa „flat” pada) dają 0. */
    private static float axis(MotionEvent event, InputDevice device, int axis) {
        float value = event.getAxisValue(axis);
        if (device != null) {
            InputDevice.MotionRange range = device.getMotionRange(axis, event.getSource());
            if (range != null && Math.abs(value) <= range.getFlat()) return 0f;
        }
        return Math.round(value * 1000f) / 1000f;
    }

    private void usePad(InputDevice device) {
        if (device != null && device.getId() != deviceId) {
            deviceId = device.getId();
            deviceName = device.getName();
        }
    }

    /** Pierwszy podłączony pad (przy starcie aplikacji i po odłączeniu pada). */
    private void findPad() {
        deviceId = -1;
        deviceName = "";
        for (int id : InputDevice.getDeviceIds()) {
            InputDevice device = InputDevice.getDevice(id);
            if (isPadDevice(device)) {
                deviceId = id;
                deviceName = device.getName();
                return;
            }
        }
    }

    private void clearState() {
        for (int i = 0; i < BUTTON_COUNT; i++) {
            keyButtons[i] = false;
            axisButtons[i] = false;
        }
        for (int i = 0; i < axes.length; i++) axes[i] = 0f;
    }

    @Override
    public void onInputDeviceAdded(int id) {
        if (deviceId == -1 && isPadDevice(InputDevice.getDevice(id))) {
            findPad();
            send();
        }
    }

    @Override
    public void onInputDeviceRemoved(int id) {
        if (id == deviceId) {
            clearState();
            findPad();
            send();
        }
    }

    @Override
    public void onInputDeviceChanged(int id) {
        if (id == deviceId && !isPadDevice(InputDevice.getDevice(id))) {
            onInputDeviceRemoved(id);
        }
    }

    private String json() {
        StringBuilder b = new StringBuilder();
        b.append("{\"connected\":").append(deviceId != -1);
        b.append(",\"id\":").append(JSONObject.quote(deviceName == null ? "" : deviceName));
        b.append(",\"buttons\":[");
        for (int i = 0; i < BUTTON_COUNT; i++) {
            if (i > 0) b.append(',');
            b.append(keyButtons[i] || axisButtons[i]);
        }
        b.append("],\"axes\":[");
        for (int i = 0; i < axes.length; i++) {
            if (i > 0) b.append(',');
            b.append(axes[i]);
        }
        b.append("]}");
        return b.toString();
    }

    private void send() {
        String state = json();
        if (state.equals(lastSent)) return;
        lastSent = state;
        webView.evaluateJavascript("window.nativePad=" + state + ";", null);
    }

    /** Po wczytaniu nowej strony wysyła stan jeszcze raz. */
    void resend() {
        lastSent = null;
        send();
    }

    void release() {
        inputManager.unregisterInputDeviceListener(this);
    }
}
